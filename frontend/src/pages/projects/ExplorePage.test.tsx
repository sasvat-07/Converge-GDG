import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API, page, project } from "../../test/fixtures";
import { renderPage } from "../../test/render";
import { server } from "../../test/server";
import { ExplorePage } from "./ExplorePage";

describe("ExplorePage", () => {
  it("sends filters to the API and keeps them in the URL", async () => {
    const seen: URLSearchParams[] = [];
    server.use(
      http.get(`${API}/api/projects/explore`, ({ request }) => {
        const params = new URL(request.url).searchParams;
        seen.push(params);
        const q = params.get("q");
        return HttpResponse.json(page(q === "robot" ? [project({ id: 2, title: "Robot Arm" })] : [project()]));
      }),
    );
    const { router } = renderPage(<ExplorePage />, { path: "/explore" });
    expect(await screen.findByText("Campus Map")).toBeInTheDocument();
    expect(seen[0].get("status")).toBe("ACTIVE");

    await userEvent.type(screen.getByLabelText("Search projects"), "robot");
    expect(await screen.findByText("Robot Arm")).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.search).toContain("q=robot"));

    await userEvent.selectOptions(screen.getByLabelText("Type"), "RESEARCH");
    await waitFor(() => expect(seen.at(-1)?.get("type")).toBe("RESEARCH"));
    expect(router.state.location.search).toContain("type=RESEARCH");
  });

  it("explains empty results and clears filters", async () => {
    renderPage(<ExplorePage />, { path: "/explore", route: "/explore?q=nothing" });
    expect(await screen.findByText("Nothing matches these filters.")).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: /Clear filters/ })[0]);
    expect(await screen.findByText(/No public projects yet/)).toBeInTheDocument();
  });

  it("shows a retryable error when loading fails", async () => {
    server.use(http.get(`${API}/api/projects/explore`, () => HttpResponse.error()));
    renderPage(<ExplorePage />, { path: "/explore" });
    expect(await screen.findByText("You're offline")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Try again/ })).toBeInTheDocument();
  });
});
