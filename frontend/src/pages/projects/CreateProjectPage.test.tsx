import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API } from "../../test/fixtures";
import { renderPage } from "../../test/render";
import { server } from "../../test/server";
import { CreateProjectPage } from "./CreateProjectPage";

const routes = [{ path: "/projects/:id", element: <h1>Project page</h1> }];

describe("CreateProjectPage", () => {
  it("requires a title and at least one skill", async () => {
    renderPage(<CreateProjectPage />, { path: "/projects/new", routes });
    await userEvent.click(await screen.findByRole("button", { name: "Create project" }));
    expect(await screen.findByText("Give your project a title")).toBeInTheDocument();
    expect(screen.getByText("Add at least one required skill")).toBeInTheDocument();
  });

  it("creates the project with the taxonomy value and opens it", async () => {
    let body: Record<string, unknown> | undefined;
    server.use(
      http.post(`${API}/api/projects`, async ({ request }) => {
        body = (await request.json()) as Record<string, unknown>;
        return HttpResponse.json({ id: 42 }, { status: 201 });
      }),
    );
    renderPage(<CreateProjectPage />, { path: "/projects/new", routes });
    await userEvent.type(await screen.findByLabelText(/Title/), "Robot");
    await userEvent.selectOptions(await screen.findByLabelText(/^Type/), "RESEARCH");
    await userEvent.type(screen.getByLabelText(/Required skills/), "ROS, Python,");
    await userEvent.click(screen.getByRole("button", { name: "Create project" }));
    expect(await screen.findByRole("heading", { name: "Project page" })).toBeInTheDocument();
    expect(body).toMatchObject({ title: "Robot", type: "RESEARCH", visibility: "PUBLIC", requiredSkills: ["ROS", "Python"] });
    expect(localStorage.getItem("converge-draft:create-project")).toBeNull();
  });

  it("offers to restore an unfinished draft", async () => {
    localStorage.setItem(
      "converge-draft:create-project",
      JSON.stringify({ title: "Half-written idea", type: "RESEARCH", visibility: "PRIVATE", description: "", requiredSkills: ["Go"], preferredTechnologies: [], domains: [], githubRepo: "" }),
    );
    renderPage(<CreateProjectPage />, { path: "/projects/new", routes });
    await userEvent.click(await screen.findByRole("button", { name: "Restore draft" }));
    expect(screen.getByLabelText(/Title/)).toHaveValue("Half-written idea");
    expect(screen.getByRole("button", { name: "Remove Go" })).toBeInTheDocument();
  });
});
