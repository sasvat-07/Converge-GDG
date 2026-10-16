import { http, HttpResponse } from "msw";
import { afterEach, describe, expect, it, vi } from "vitest";
import { API } from "../test/fixtures";
import { problem, server } from "../test/server";
import { apiFetch, ApiError, configureHttp, errorMessage } from "./http";

describe("apiFetch", () => {
  const onUnauthorized = vi.fn();
  afterEach(() => {
    onUnauthorized.mockReset();
    configureHttp({ getToken: () => null, onUnauthorized: () => {} });
  });

  it("sends the token, a request id and JSON", async () => {
    let seen: Headers | undefined;
    server.use(
      http.post(`${API}/api/thing`, async ({ request }) => {
        seen = request.headers;
        return HttpResponse.json({ echoed: await request.json() });
      }),
    );
    configureHttp({ getToken: () => "abc", onUnauthorized });
    await expect(apiFetch("/api/thing", { method: "POST", json: { a: 1 } })).resolves.toEqual({ echoed: { a: 1 } });
    expect(seen?.get("Authorization")).toBe("Bearer abc");
    expect(seen?.get("X-Request-ID")).toBeTruthy();
    expect(seen?.get("Content-Type")).toBe("application/json");
  });

  it("turns problem+json into ApiError with field errors", async () => {
    server.use(http.post(`${API}/api/thing`, () => problem(400, "validation_failed", "Some fields are invalid", { title: "required" })));
    const error = await apiFetch("/api/thing", { method: "POST", json: {} }).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, code: "validation_failed", fieldErrors: { title: "required" } });
    expect(errorMessage(error)).toBe("Some fields are invalid");
  });

  it("reports network failures clearly", async () => {
    server.use(http.get(`${API}/api/thing`, () => HttpResponse.error()));
    await expect(apiFetch("/api/thing")).rejects.toMatchObject({ code: "network_error", status: 0 });
  });

  it("signals an expired session only for authenticated requests", async () => {
    server.use(http.get(`${API}/api/thing`, () => problem(401, "invalid_token", "expired")));
    configureHttp({ getToken: () => null, onUnauthorized });
    await expect(apiFetch("/api/thing")).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).not.toHaveBeenCalled();
    configureHttp({ getToken: () => "abc", onUnauthorized });
    await expect(apiFetch("/api/thing")).rejects.toMatchObject({ status: 401 });
    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it("returns undefined for 204", async () => {
    server.use(http.delete(`${API}/api/thing`, () => new HttpResponse(null, { status: 204 })));
    await expect(apiFetch("/api/thing", { method: "DELETE" })).resolves.toBeUndefined();
  });
});
