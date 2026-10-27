# Converge web app

React 19 + TypeScript + Vite single-page app. It is deployed on Vercel.

## Run it

```bash
npm ci
npm run dev        # http://localhost:5173; /api and /auth are proxied to the API on :8080
```

Start the backend first (`docker compose up` at the repository root).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Type-check and production build to `dist/` |
| `npm run lint` | ESLint, zero warnings allowed |
| `npm run typecheck` | `tsc -b` |
| `npm test` / `npm run test:watch` | Vitest + Testing Library + MSW |
| `npm run test:coverage` | Same, with coverage thresholds |
| `npm run test:e2e` | Playwright against the full stack (see below) |
| `npm run api:types` | Regenerate `src/api/schema.d.ts` from `docs/api/openapi.json` |

### End-to-end tests

```bash
# from the repository root
docker compose -f compose.yml -f compose.e2e.yml up -d --build --wait
cd frontend && npx playwright install chromium && npm run test:e2e
```

Gemini is replaced by a WireMock stub and embeddings are faked, so results are deterministic.

## Configuration

| Variable | Notes |
|---|---|
| `VITE_API_BASE_URL` | API origin. Leave unset in dev (proxy). **Required** for production builds; use `same-origin` if the API is served under the same host. |

Microsoft sign-in is configured on the API (`/auth/config`); the app reads it at runtime.
Security headers and the CSP are in `vercel.json`. Update `connect-src` there if the API origin changes.

## Architecture

See [docs/frontend/GUIDE.md](../docs/frontend/GUIDE.md).
