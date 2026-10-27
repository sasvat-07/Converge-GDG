// Load test for the read-heavy paths (TEST-8). Run against a staging stack, never production:
//   k6 run -e BASE_URL=http://localhost:8080 -e EMAIL=load@e2e.test -e PASSWORD=... tests/load/explore.k6.js
// Baseline target at campus scale: p95 < 300 ms for explore and project pages.
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  scenarios: {
    browse: { executor: "ramping-vus", startVUs: 1, stages: [{ duration: "30s", target: 25 }, { duration: "1m", target: 25 }, { duration: "15s", target: 0 }] },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{endpoint:explore}": ["p(95)<300"],
    "http_req_duration{endpoint:project}": ["p(95)<300"],
  },
};

const BASE = __ENV.BASE_URL || "http://localhost:8080";

export function setup() {
  const res = http.post(`${BASE}/auth/login`, JSON.stringify({ email: __ENV.EMAIL, password: __ENV.PASSWORD }), {
    headers: { "Content-Type": "application/json" },
  });
  check(res, { "logged in": (r) => r.status === 200 });
  return { token: res.json("token") };
}

export default function ({ token }) {
  const headers = { Authorization: `Bearer ${token}` };
  const explore = http.get(`${BASE}/api/projects/explore?size=12&sort=NEWEST`, { headers, tags: { endpoint: "explore" } });
  check(explore, { "explore 200": (r) => r.status === 200 });
  const first = explore.json("content.0.id");
  if (first) {
    const project = http.get(`${BASE}/api/projects/${first}`, { headers, tags: { endpoint: "project" } });
    check(project, { "project 200": (r) => r.status === 200 });
  }
  http.get(`${BASE}/api/projects/explore?q=web&skill=python`, { headers, tags: { endpoint: "explore" } });
  sleep(1);
}
