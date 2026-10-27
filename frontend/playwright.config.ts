import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests against the real stack. Start it first:
 *   docker compose -f compose.yml -f compose.e2e.yml up -d --build --wait
 * then `npm run test:e2e`. The web app is built and served by `vite preview`, which proxies
 * /api and /auth to the API on :8080.
 */
const CI = Boolean(process.env.CI);

export default defineConfig({
  testDir: "./e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: CI ? 1 : 0,
  reporter: CI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:4173",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run build && npm run preview -- --port 4173 --strictPort",
        env: { VITE_API_BASE_URL: "same-origin" },
        url: "http://localhost:4173",
        reuseExistingServer: !CI,
        timeout: 240_000,
      },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"], channel: process.env.PW_CHANNEL },
      testMatch: /navigation\.spec\.ts/,
    },
  ],
});
