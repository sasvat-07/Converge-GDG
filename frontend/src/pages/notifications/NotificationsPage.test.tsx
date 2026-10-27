import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { API, invite, page } from "../../test/fixtures";
import { renderPage } from "../../test/render";
import { problem, server } from "../../test/server";
import { NotificationsPage } from "./NotificationsPage";

describe("NotificationsPage", () => {
  it("accepts an invitation", async () => {
    let pending = [invite()];
    server.use(
      http.get(`${API}/api/requests/incoming`, () => HttpResponse.json(page(pending))),
      http.post(`${API}/api/requests/100/accept`, () => {
        pending = [];
        return HttpResponse.json({ ...invite(), status: "ACCEPTED" });
      }),
    );
    renderPage(<NotificationsPage />, { path: "/notifications" });
    const card = (await screen.findByText(/Grace Hopper invited you to Campus Map/)).closest("li")!;
    await userEvent.click(within(card).getByRole("button", { name: /Accept/ }));
    expect(await screen.findByText("You joined Campus Map")).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByText(/invited you to Campus Map/)).not.toBeInTheDocument());
  });

  it("puts the card back and explains when the server refuses", async () => {
    server.use(
      http.get(`${API}/api/requests/incoming`, () => HttpResponse.json(page([invite()]))),
      http.post(`${API}/api/requests/100/accept`, () => problem(409, "project_not_active", "This project is no longer recruiting")),
    );
    renderPage(<NotificationsPage />, { path: "/notifications" });
    const card = (await screen.findByText(/invited you to Campus Map/)).closest("li")!;
    await userEvent.click(within(card).getByRole("button", { name: /Accept/ }));
    expect(await screen.findByText("This project is no longer recruiting")).toBeInTheDocument();
    expect(within(card).getByRole("button", { name: /Accept/ })).toBeInTheDocument();
  });

  it("shows rating prompts as dismissable", async () => {
    server.use(
      http.get(`${API}/api/requests/incoming`, () =>
        HttpResponse.json(page([invite({ id: 7, type: "RATING", requester: null, ratee: { userId: 3, name: "Linus", avatarColor: null } })])),
      ),
    );
    renderPage(<NotificationsPage />, { path: "/notifications" });
    const card = (await screen.findByText(/Rate Linus on Campus Map/)).closest("li")!;
    expect(within(card).queryByRole("button", { name: /Accept/ })).not.toBeInTheDocument();
    expect(within(card).getByRole("button", { name: /Dismiss/ })).toBeInTheDocument();
  });
});
