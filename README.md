# Converge

**Find your project team on campus.** Converge connects students who want to build things,
including hackathon squads, research groups, open-source crews and startup ideas. It matches
people by what they can actually do.

- **Your resume does the talking.** Upload it once. AI extracts your skills and interests, and you can fix anything it got wrong.
- **Teammates who fit.** Post a project and get suggestions ranked by skills, experience and track record, with the skills each person brings.
- **Built for campus.** Sign in with your college Microsoft account; sign-up can be limited to your institution's domain.
- **You control your data.** Choose who sees your profile, download everything, or delete your account at any time.

[![Web app](https://github.com/sasvat007/Converge-GDG/actions/workflows/frontend.yml/badge.svg)](https://github.com/sasvat007/Converge-GDG/actions/workflows/frontend.yml)
[![API](https://github.com/sasvat007/Converge-GDG/actions/workflows/api.yml/badge.svg)](https://github.com/sasvat007/Converge-GDG/actions/workflows/api.yml)
[![ML service](https://github.com/sasvat007/Converge-GDG/actions/workflows/ml.yml/badge.svg)](https://github.com/sasvat007/Converge-GDG/actions/workflows/ml.yml)
[![End-to-end](https://github.com/sasvat007/Converge-GDG/actions/workflows/e2e.yml/badge.svg)](https://github.com/sasvat007/Converge-GDG/actions/workflows/e2e.yml)
[![Security](https://github.com/sasvat007/Converge-GDG/actions/workflows/security.yml/badge.svg)](https://github.com/sasvat007/Converge-GDG/actions/workflows/security.yml)

![Dashboard](docs/design/screenshot-dashboard.png)

## Architecture

```mermaid
flowchart LR
    browser["Web app<br/>React + Vite<br/>(Vercel)"]
    api["Core API<br/>Spring Boot<br/>/auth, /api"]
    ml["Matching service<br/>Django<br/>embeddings + scoring"]
    db1[("PostgreSQL<br/>converge_api")]
    db2[("PostgreSQL<br/>converge_ml")]
    gemini["Google Gemini<br/>resume parsing,<br/>embeddings"]
    ms["Microsoft Entra ID<br/>campus sign-in"]

    browser -- "HTTPS + JWT" --> api
    browser -. "MSAL popup" .-> ms
    api -- "verifies ID tokens (JWKS)" --> ms
    api --> db1
    api -- "parse resume" --> gemini
    api -- "X-Service-Token<br/>(outbox, retried)" --> ml
    ml --> db2
    ml -- "embed text" --> gemini
```

| Part | Path | What it does |
|---|---|---|
| Web app | [`frontend/`](frontend/README.md) | React 19, TypeScript, TanStack Query; talks only to the API |
| Core API | [`backend/chatbot/`](backend/chatbot/README.md) | Accounts, profiles, resumes, projects, teams, notifications; Flyway-managed schema |
| Matching service | [`converge/`](converge/README.md) | Stores resume/project documents, embeds them and ranks candidates for a project |
| Contracts | [`contracts/`](contracts/README.md) | JSON Schemas for every API ↔ ML payload, tested on both sides |

More: [architecture](docs/ARCHITECTURE.md) · [matching model](docs/MATCHING.md) · [API reference](docs/API.md) ·
[configuration](docs/CONFIGURATION.md) · [deployment](docs/DEPLOYMENT.md) · [decision records](docs/adr/)

## Quick start

You need Docker and Node.js 22+.

```bash
git clone https://github.com/sasvat007/Converge-GDG.git && cd Converge-GDG
cp .env.example .env              # optional: add GEMINI_API_KEY for real resume parsing
docker compose up --build -d      # Postgres, matching service (:8000) and API (:8080)
cd frontend && npm ci && npm run dev
```

Open <http://localhost:5173> and create an account. Without a Gemini key, uploaded resumes are
stored but marked "couldn't read". Add your skills by hand under *Settings → Resume & skills*, or
set `GEMINI_API_KEY` in `.env`. Matching runs offline with deterministic embeddings
(`EMBEDDING_BACKEND=fake`) unless you switch it to `google`.

Useful URLs while developing:

- API docs (Swagger UI): <http://localhost:8080/swagger-ui.html>. Set `API_PROFILE=dev` in `.env`; production hides it.
- API health: <http://localhost:8080/actuator/health>
- Matching service health: <http://localhost:8000/health>

## Running the tests

| Suite | Command | Needs |
|---|---|---|
| API (unit, integration, security, contracts, migrations) | `cd backend/chatbot && ./mvnw verify` | Docker (Testcontainers) |
| Matching service | `cd converge && pip install -r requirements-dev.txt && pytest` | Python 3.13 |
| Web app | `cd frontend && npm test` | Node 22+ |
| End-to-end (Playwright + axe) | `docker compose -f compose.yml -f compose.e2e.yml up -d --build --wait` then `cd frontend && npm run test:e2e` | Docker, Node |

All of these run in CI on every pull request; see [`.github/workflows/`](.github/workflows/).

## Repository map

```
backend/chatbot/   Spring Boot API (package dev.converge.api), Flyway migrations, tests
converge/          Django matching service; research/ holds offline prototypes (not deployed)
frontend/          React web app, Vitest unit tests, Playwright e2e tests
contracts/         JSON Schemas shared by the API and the matching service
docs/              Architecture, matching model, API, configuration, deployment, ADRs
deploy/            Database init scripts used by compose
tests/load/        k6 load test
compose.yml        Local/CI stack;  compose.e2e.yml adds the Gemini stub for end-to-end tests
```

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow (branches, commits, tests, reviews).
Report security problems privately, as described in [SECURITY.md](SECURITY.md). Everyone is expected
to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE)
