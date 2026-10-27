import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API, invite, me, page, project } from "../../test/fixtures";
import { renderPage } from "../../test/render";
import { server } from "../../test/server";
import { DashboardPage } from "./DashboardPage";

describe("DashboardPage", () => {
  it("greets the member and lists projects and pending items", async () => {
    server.use(
      http.get(`${API}/api/projects/mine`, () => HttpResponse.json(page([project()]))),
      http.get(`${API}/api/requests/incoming`, () => HttpResponse.json(page([invite()]))),
      http.get(`${API}/api/requests/summary`, () => HttpResponse.json({ invites: 1, joinRequests: 0, ratings: 0, total: 1 })),
    );
    renderPage(<DashboardPage />, { path: "/dashboard" });
    expect(await screen.findByRole("heading", { level: 1, name: /Ada/ })).toBeInTheDocument();
    expect(await screen.findByText("Campus Map")).toBeInTheDocument();
    expect(screen.getByText(/Grace Hopper invited you to Campus Map/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "View all" })).toHaveAttribute("href", "/projects/mine");
  });

  it("shows the getting-started checklist until it is dismissed", async () => {
    let dismissed = false;
    server.use(
      http.get(`${API}/api/me`, () => {
        const m = me({ profile: { parseStatus: "NONE", resumeFile: null, resume: null } });
        return HttpResponse.json({ ...m, settings: { ...m.settings, onboardingDismissed: dismissed } });
      }),
      http.patch(`${API}/api/me/settings`, async ({ request }) => {
        dismissed = ((await request.json()) as { onboardingDismissed?: boolean }).onboardingDismissed ?? false;
        return HttpResponse.json({ ...me().settings, onboardingDismissed: dismissed });
      }),
    );
    renderPage(<DashboardPage />, { path: "/dashboard" });
    expect(await screen.findByRole("heading", { name: "Getting started" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Upload your resume" })).toBeInTheDocument();
    expect(screen.getByText(/No resume yet/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Hide getting started checklist" }));
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("heading", { name: "Getting started" })).not.toBeInTheDocument();
  });
});
