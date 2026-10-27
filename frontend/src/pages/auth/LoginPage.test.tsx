import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API, me } from "../../test/fixtures";
import { renderPage } from "../../test/render";
import { problem, server } from "../../test/server";
import { LoginPage } from "./LoginPage";

const routes = [
  { path: "/dashboard", element: <h1>Dashboard page</h1> },
  { path: "/onboarding", element: <h1>Onboarding page</h1> },
];

describe("LoginPage", () => {
  it("validates before calling the API", async () => {
    renderPage(<LoginPage />, { path: "/login", signedIn: false, routes });
    await userEvent.click(await screen.findByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Enter a valid e-mail address")).toBeInTheDocument();
    expect(screen.getByText("Enter your password")).toBeInTheDocument();
  });

  it("shows the server's message on failure", async () => {
    server.use(http.post(`${API}/auth/login`, () => problem(401, "invalid_credentials", "Invalid e-mail or password")));
    renderPage(<LoginPage />, { path: "/login", signedIn: false, routes });
    await userEvent.type(await screen.findByLabelText("E-mail"), "ada@campus.edu");
    await userEvent.type(screen.getByLabelText("Password"), "wrong");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText("Invalid e-mail or password")).toBeInTheDocument();
  });

  it("signs in and goes to the dashboard (or onboarding for members without a resume)", async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json({ token: "new-token", expiresAt: "2030-01-01T00:00:00Z", newAccount: false, me: me() }),
      ),
    );
    renderPage(<LoginPage />, { path: "/login", signedIn: false, routes });
    await userEvent.type(await screen.findByLabelText("E-mail"), "ada@campus.edu");
    await userEvent.type(screen.getByLabelText("Password"), "Corr3ct-Horse");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("heading", { name: "Dashboard page" })).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBe("new-token");
  });

  it("sends new members to onboarding", async () => {
    server.use(
      http.post(`${API}/auth/login`, () =>
        HttpResponse.json({ token: "t", expiresAt: "2030-01-01T00:00:00Z", newAccount: false, me: me({ profile: { parseStatus: "NONE", resume: null, resumeFile: null } }) }),
      ),
    );
    renderPage(<LoginPage />, { path: "/login", signedIn: false, routes });
    await userEvent.type(await screen.findByLabelText("E-mail"), "ada@campus.edu");
    await userEvent.type(screen.getByLabelText("Password"), "Corr3ct-Horse");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByRole("heading", { name: "Onboarding page" })).toBeInTheDocument();
  });

  it("offers Microsoft sign-in when the API enables it", async () => {
    server.use(
      http.get(`${API}/auth/config`, () =>
        HttpResponse.json({ passwordLoginEnabled: false, allowedEmailDomains: ["campus.edu"], microsoft: { enabled: true, clientId: "id", tenantId: "t" } }),
      ),
    );
    renderPage(<LoginPage />, { path: "/login", signedIn: false, routes });
    expect(await screen.findByRole("button", { name: /campus Microsoft account/ })).toBeInTheDocument();
    expect(screen.queryByLabelText("Password")).not.toBeInTheDocument();
  });
});
