import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import { API, me, page, taxonomy } from "./fixtures";

/** Default happy-path API; tests override per case with server.use(...). */
export const handlers = [
  http.get(`${API}/auth/config`, () =>
    HttpResponse.json({ passwordLoginEnabled: true, allowedEmailDomains: [], microsoft: { enabled: false, clientId: null, tenantId: null } }),
  ),
  http.get(`${API}/api/meta/taxonomy`, () => HttpResponse.json(taxonomy)),
  http.get(`${API}/api/me`, () => HttpResponse.json(me())),
  http.get(`${API}/api/requests/summary`, () => HttpResponse.json({ invites: 0, joinRequests: 0, ratings: 0, total: 0 })),
  http.get(`${API}/api/requests/incoming`, () => HttpResponse.json(page([]))),
  http.get(`${API}/api/projects/mine`, () => HttpResponse.json(page([]))),
  http.get(`${API}/api/projects/explore`, () => HttpResponse.json(page([]))),
];

export const server = setupServer(...handlers);

export function problem(status: number, code: string, detail: string, errors?: Record<string, string>) {
  return HttpResponse.json({ status, code, detail, title: "Error", ...(errors ? { errors } : {}) }, { status });
}
