# Converge

> A campus collaboration platform that helps students find capable teammates for hackathons, research, open source, and startup projects.

[![Web app](https://github.com/sasvat007/Converge-GDG/actions/workflows/frontend.yml/badge.svg)](https://github.com/sasvat007/Converge-GDG/actions/workflows/frontend.yml)
[![API](https://github.com/sasvat007/Converge-GDG/actions/workflows/api.yml/badge.svg)](https://github.com/sasvat007/Converge-GDG/actions/workflows/api.yml)
[![Matching service](https://github.com/sasvat007/Converge-GDG/actions/workflows/ml.yml/badge.svg)](https://github.com/sasvat007/Converge-GDG/actions/workflows/ml.yml)
[![End-to-end](https://github.com/sasvat007/Converge-GDG/actions/workflows/e2e.yml/badge.svg)](https://github.com/sasvat007/Converge-GDG/actions/workflows/e2e.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

![Converge dashboard](docs/design/screenshot-dashboard.png)

Converge turns a student's skills, interests, experience, and availability into practical project recommendations. Students can create projects, explore opportunities, invite teammates, and receive AI-assisted suggestions that explain the skills each candidate brings to a team.

## Highlights

- **Resume-informed profiles** — upload a PDF resume, review the extracted details, and keep every skill editable.
- **Purposeful project discovery** — search and filter projects by type, skills, domains, status, and more.
- **Explainable teammate suggestions** — candidates are ranked with semantic relevance, required-skill coverage, experience fit, and platform track record.
- **Campus-ready identity and privacy** — support password sign-in and Microsoft Entra ID, institution-domain restrictions, profile visibility controls, data export, and account deletion.
- **Built for collaboration** — project teams, invitations, request history, notifications, dashboards, accessibility settings, keyboard navigation, and an admin resync console.
- **Production-minded foundation** — transactional outbox sync, Flyway migrations, typed API contracts, OpenAPI drift checks, end-to-end coverage, security scanning, and containerized local development.

## Architecture

```mermaid
flowchart LR
    browser["Web app<br/>React + Vite"]
    api["Core API<br/>Spring Boot"]
    matcher["Matching service<br/>Django"]
    coreDb[("PostgreSQL<br/>converge_api")]
    matchingDb[("PostgreSQL<br/>converge_ml")]
    gemini["Google Gemini<br/>parsing + embeddings"]
    entra["Microsoft Entra ID<br/>campus sign-in"]

    browser -->|"HTTPS + JWT"| api
    browser -.->|"MSAL popup"| entra
    api -->|"verify ID token"| entra
    api --> coreDb
    api -->|"outbox + service token"| matcher
    matcher --> matchingDb
    api -->|"parse resumes"| gemini
    matcher -->|"embed semantic text"| gemini
```

The browser talks only to the Core API. The API owns accounts, projects, permissions, and the public API; it synchronizes resume and project data to the internal matching service through a transactional outbox. The matching service can be rebuilt from API-owned data when needed.

| Component | Location | Responsibility |
| --- | --- | --- |
| Web app | [`frontend/`](frontend/README.md) | React 19 / TypeScript interface, client state, accessibility, and end-to-end flows |
| Core API | [`backend/chatbot/`](backend/chatbot/README.md) | Authentication, profiles, resumes, projects, teams, notifications, administration, and database migrations |
| Matching service | [`converge/`](converge/README.md) | Resume/project documents, embeddings, semantic retrieval, and candidate ranking |
| Shared contracts | [`contracts/`](contracts/README.md) | Versioned JSON Schemas shared by the API and matching service |

## Quick start

### Prerequisites

- Docker and Docker Compose
- Node.js 22 or later

Python 3.13 and Java 17 are only required when running the matching service or API outside Docker.

### Run locally

```bash
git clone https://github.com/sasvat007/Converge-GDG.git
cd Converge-GDG
cp .env.example .env
docker compose up --build -d

cd frontend
npm ci
npm run dev
```

Open [http://localhost:5173](http://localhost:5173), create an account, and complete onboarding.

The Docker stack starts PostgreSQL, the Core API on port `8080`, and the matching service on port `8000`. The Vite development server proxies `/api` and `/auth` to the API.

### Local service URLs

| Service | URL |
| --- | --- |
| Web app | [http://localhost:5173](http://localhost:5173) |
| API health | [http://localhost:8080/actuator/health](http://localhost:8080/actuator/health) |
| API docs | [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html) — available with `API_PROFILE=dev` |
| Matching service health | [http://localhost:8000/health](http://localhost:8000/health) |

### Optional AI configuration

Converge runs offline with deterministic embeddings when `EMBEDDING_BACKEND=fake`. To enable Gemini resume parsing and production embeddings, set `GEMINI_API_KEY` in the root `.env`; see the [configuration guide](docs/CONFIGURATION.md) for the full variable reference. Without a Gemini key, resume uploads are retained and members can add their skills manually.

## How matching works

1. The API normalizes a project's requirements and a member's profile into concise semantic text.
2. The matching service embeds both documents and uses cosine similarity to identify relevant candidates.
3. Qualified candidates are ranked by semantic relevance, required-skill coverage, experience fit, and a trust score based on completed projects.
4. The API excludes the project owner, existing team members, pending invitees, administrators, and disabled accounts before returning results.

Suggestion responses include matched and missing skills so project owners can make an informed decision. See the [matching model](docs/MATCHING.md) for thresholds, weights, and scoring details.

## Testing

| Area | Command | Requirements |
| --- | --- | --- |
| Core API | `cd backend/chatbot && ./mvnw verify` | Docker for Testcontainers |
| Matching service | `cd converge && pip install -r requirements-dev.txt && pytest` | Python 3.13 |
| Web app | `cd frontend && npm test` | Node.js 22+ |
| Browser end-to-end | `docker compose -f compose.yml -f compose.e2e.yml up -d --build --wait` then `cd frontend && npm run test:e2e` | Docker, Node.js 22+ |
| Load test | `k6 run -e BASE_URL=http://localhost:8080 -e EMAIL=<email> -e PASSWORD=<password> tests/load/explore.k6.js` | k6 and a non-production stack |

GitHub Actions runs application, matching-service, browser, dependency, code-scanning, and secret-scanning checks. API responses are documented in OpenAPI, and CI prevents the implementation and committed specification from drifting apart.

## Repository layout

```text
backend/chatbot/  Spring Boot Core API, Flyway migrations, and Java tests
converge/         Django matching service, Python tests, and historical research prototypes
frontend/         React web app, Vitest tests, and Playwright scenarios
contracts/        Shared API-to-matching-service JSON Schemas
docs/             Architecture, API, deployment, configuration, and ADRs
deploy/            Compose-time database initialization
tests/load/        k6 load-test scenario
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md) — service boundaries, data ownership, security model, and key flows
- [API reference](docs/API.md) — authentication, endpoint conventions, and internal matching APIs
- [Configuration](docs/CONFIGURATION.md) — local and production environment variables, including Microsoft Entra setup
- [Deployment](docs/DEPLOYMENT.md) — Vercel, container images, production topology, and secret rotation guidance
- [Architecture decision records](docs/adr/README.md) — significant design decisions and their context
- [Known issues and roadmap](KNOWN_ISSUES.md) — completed improvements and remaining work
- [Changelog](CHANGELOG.md) — release history

## Security and privacy

Converge limits sensitive profile and resume data according to account relationships and user settings. The API returns `404` for resources a caller is not allowed to discover, validates uploaded PDFs, rate-limits authentication endpoints, supports token revocation, and records sensitive admin activity.

Please do not open public issues for security vulnerabilities. Follow the private reporting process in [SECURITY.md](SECURITY.md). If you deploy this repository, first complete the secret-rotation steps in the [deployment guide](docs/DEPLOYMENT.md).

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md) for setup, branch, test, and review expectations, and follow the [Code of Conduct](CODE_OF_CONDUCT.md) in all project spaces.

## License

Distributed under the [MIT License](LICENSE).
