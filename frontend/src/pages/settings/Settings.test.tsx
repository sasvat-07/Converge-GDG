import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API } from "../../test/fixtures";
import { renderPage } from "../../test/render";
import { server } from "../../test/server";
import { AppearanceSettings } from "./AppearanceSettings";
import { DataSettings } from "./DataSettings";
import { ProfileSettings } from "./ProfileSettings";

describe("Settings", () => {
  it("applies appearance choices immediately and remembers them", async () => {
    renderPage(<AppearanceSettings />, { path: "/settings/appearance" });
    await userEvent.click(await screen.findByLabelText("Dark"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    await userEvent.click(screen.getByLabelText(/Compact/));
    expect(document.documentElement.dataset.density).toBe("compact");
    await userEvent.click(screen.getByLabelText(/Reduce motion/));
    expect(document.documentElement.dataset.motion).toBe("reduce");
    expect(localStorage.getItem("converge-theme")).toBe("dark");
  });

  it("deletes the account only after the e-mail is typed", async () => {
    let deletedWith: string | undefined;
    server.use(
      http.delete(`${API}/api/me`, async ({ request }) => {
        deletedWith = ((await request.json()) as { confirmEmail: string }).confirmEmail;
        return new HttpResponse(null, { status: 204 });
      }),
    );
    renderPage(<DataSettings />, { path: "/settings/data", publicRoutes: [{ path: "/", element: <h1>Home</h1> }] });
    await userEvent.click(await screen.findByRole("button", { name: /Delete my account/ }));
    const confirm = screen.getByRole("button", { name: "Delete account" });
    expect(confirm).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/to confirm/), "ADA@campus.edu");
    expect(confirm).toBeEnabled();
    await userEvent.click(confirm);
    expect(await screen.findByRole("heading", { name: "Home" })).toBeInTheDocument();
    expect(deletedWith).toBe("ADA@campus.edu");
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("validates profile links and shows server-side field errors", async () => {
    server.use(
      http.patch(`${API}/api/me/profile`, () =>
        HttpResponse.json(
          { status: 400, code: "validation_failed", detail: "Some fields are invalid", errors: { department: "too long" } },
          { status: 400 },
        ),
      ),
    );
    renderPage(<ProfileSettings />, { path: "/settings/profile" });
    const github = await screen.findByLabelText("GitHub");
    await userEvent.type(github, "github.com/ada");
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByText("Start with https://")).toBeInTheDocument();
    await userEvent.clear(github);
    await userEvent.type(screen.getByLabelText("Department"), "!");
    await userEvent.click(screen.getByRole("button", { name: "Save profile" }));
    expect(await screen.findByText("too long")).toBeInTheDocument();
  });
});
