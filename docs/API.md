# API reference

The Core API is documented with OpenAPI. The committed spec at [`docs/api/openapi.json`](api/openapi.json)
is always current: CI fails if it drifts from the code. You can:

- browse it locally at <http://localhost:8080/swagger-ui.html> (dev profile), or
- paste the file into any OpenAPI viewer.

The web app's TypeScript types are generated from it (`cd frontend && npm run api:types`).

## Conventions

- **Auth:** `Authorization: Bearer <token>` from `/auth/login`, `/auth/register` or `/auth/microsoft`. Public endpoints are `/auth/*`, `GET /api/meta/taxonomy` and `/actuator/health`.
- **Errors:** RFC 9457 problem+json with a stable `code`:
  ```json
  { "status": 400, "title": "Bad Request", "detail": "Some fields are invalid",
    "code": "validation_failed", "errors": { "email": "must be a well-formed email address" } }
  ```
- **Not found vs forbidden:** resources you may not see return `404`, not `403`.
- **Pagination:** `?page=0&size=12` returns `{ content, page, size, totalElements, totalPages }`.
- **Correlation:** send `X-Request-ID` (8–64 chars of `[A-Za-z0-9._-]`); it's echoed back and logged.
- **PATCH bodies:** `null` or an omitted field means "leave unchanged"; for strings, `""` clears the value.

## Endpoints

| Area | Method and path | Notes |
|---|---|---|
| Auth | `GET /auth/config` | Which sign-in methods are on, plus the allowed e-mail domains |
| | `POST /auth/register` | `{email, password, name?, year?, department?, institution?, availability?}` |
| | `POST /auth/login` | Generic error for unknown e-mail or wrong password; rate limited |
| | `POST /auth/microsoft` | `{idToken}` from MSAL; creates or links the account |
| Me | `GET /api/me` | Account, profile (with parsed resume and parse status) and settings |
| | `PATCH /api/me/profile` | Profile fields, links, avatar colour |
| | `PUT /api/me/skills` | Replace the five skill groups used for matching |
| | `POST /api/me/resume` | `multipart/form-data` field `file`; PDF ≤ 5 MB; returns `202` and parses in the background |
| | `POST /api/me/resume/reparse` | Run parsing again |
| | `GET /api/me/resume` | Download your PDF |
| | `GET/PATCH /api/me/settings` | Privacy and notification settings |
| | `GET /api/me/export` | ZIP: account, projects, requests, resume |
| | `DELETE /api/me` | `{confirmEmail}`; see ARCHITECTURE.md for what happens to projects |
| Members | `GET /api/users/{userId}` | Subject to the member's visibility setting |
| | `GET /api/users/{userId}/resume` | Only for connected members and admins |
| Projects | `POST /api/projects` | Caller becomes owner |
| | `GET /api/projects/explore` | `q, type, skill, domain, status (default ACTIVE), sort (NEWEST, OLDEST, TITLE), page, size ≤ 50` |
| | `GET /api/projects/mine` | `role (OWNER/MEMBER), status, page, size` |
| | `GET /api/projects/{id}` | Includes members and `viewerRole` (OWNER, MEMBER, INVITED, NONE) |
| | `POST /api/projects/{id}/complete` | Owner only, idempotent |
| | `POST /api/projects/{id}/invites` | Owner only; `{userId}` or `{email}`, optional `message` |
| | `GET /api/projects/{id}/suggestions?top=6` | Owner only; `409 project_not_indexed`, `503 ml_unavailable` |
| Requests | `GET /api/requests/incoming` | `status, type, page, size` |
| | `GET /api/requests/summary` | Badge counts, honouring notification settings |
| | `POST /api/requests/{id}/accept`, `/decline`, `/cancel` | Target accepts/declines; requester cancels |
| Meta | `GET /api/meta/taxonomy` | Project types (with ML category), statuses, availability… |
| Admin | `GET /api/admin/ml/status`, `POST /api/admin/ml/resync` | ML reachability and sync backlog |
| | `GET /api/admin/resumes/export` | Streamed ZIP, audited |
| | `GET /api/admin/audit` | Last 50 audit entries |

## Matching service (internal)

Only the Core API calls it, with `X-Service-Token`. Payload shapes are defined in
[`contracts/`](../contracts/README.md):

| Method and path | Purpose |
|---|---|
| `POST /api/resume/json/` | Upsert a resume document and its embedding |
| `DELETE /api/resume/{resume_id}/` | Forget a resume, its embedding and its ratings |
| `POST /api/project/embed/` | Upsert a project document and its embedding |
| `DELETE /api/project/{project_id}/` | Forget a project |
| `POST /api/project/match/{project_id}/?top=N` | Ranked candidates |
| `POST /api/ratings/submit/`, `GET /api/ratings/user/{id}/` | Peer ratings (not used by the web app yet) |
| `GET /health` | Public liveness and readiness |
