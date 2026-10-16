import { screen, waitFor } from "@testing-library/react";
import { http } from "msw";
import { describe, expect, it } from "vitest";
import { API } from "../test/fixtures";
import { renderPage } from "../test/render";
import { problem, server } from "../test/server";
import { useSession } from "./session";

function Status() {
  const { status, me } = useSession();
  return (
    <p>
      {status}:{me?.profile.name ?? "-"}
    </p>
  );
}

describe("SessionProvider", () => {
  it("loads the member when a token is stored", async () => {
    renderPage(<Status />, { guard: false });
    expect(await screen.findByText("authenticated:Ada Lovelace")).toBeInTheDocument();
  });

  it("signs out when the API says the token is invalid", async () => {
    server.use(http.get(`${API}/api/me`, () => problem(401, "invalid_token", "expired")));
    renderPage(<Status />, { guard: false });
    expect(await screen.findByText("anonymous:-")).toBeInTheDocument();
    expect(localStorage.getItem("token")).toBeNull();
  });

  it("keeps the session when the API is temporarily failing", async () => {
    server.use(http.get(`${API}/api/me`, () => problem(503, "unavailable", "down")));
    renderPage(<Status />, { guard: false });
    await waitFor(() => expect(screen.getByText("error:-")).toBeInTheDocument(), { timeout: 4000 });
    expect(localStorage.getItem("token")).toBe("test-token");
  });

  it("is anonymous without a token", async () => {
    renderPage(<Status />, { signedIn: false });
    expect(await screen.findByText("anonymous:-")).toBeInTheDocument();
  });
});
