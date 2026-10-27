# Known issues: status index

The original triage list (2026-09-08) found 35 issues across the API and web app. This page tracks
where each one stands after the October 2026 rebuild (v0.2.0). The full original write-up is in git
history: `git show f4bc586:KNOWN_ISSUES.md`.

**Status:** ✅ fixed and covered by tests · 🟡 partly fixed · ⬜ open

## Critical

| # | Issue | Status | Notes |
|---|---|---|---|
| 1 | Deployed web app called `localhost` | ✅ | `VITE_API_BASE_URL`, required for production builds |
| 2 | Hardcoded JWT secret fallback | ✅ | Startup fails without a ≥ 32-byte secret |
| 3 | Anyone could read any profile or resume | ✅ | Relationship-based access, 404 otherwise; security tests per endpoint |
| 4 | Private projects weren't private | ✅ | `ProjectAccess`; suggestions are for the owner only |
| 5 | Rating was wired up but non-functional | 🟡 | Rating prompts no longer go through the join path: they can be dismissed, and accepting one returns a clear 409. **Rating submission (form + `POST /api/projects/{id}/ratings`) is still to do.** The ML rating store and aggregate already exist |
| 6 | `docker-compose up` couldn't start the app | ✅ | One root `compose.yml` runs everything |

## High

| # | Issue | Status | Notes |
|---|---|---|---|
| 7 | `/api/upload` destroyed resume data | ✅ | Replaced by a multipart resume upload; the profile is kept |
| 8 | Duplicate rating prompts; complete not idempotent | ✅ | |
| 9 | Hand-built Gemini request body | ✅ | Typed request with structured output (`responseSchema`) |
| 10 | Hardcoded ML hosts | ✅ | `CONVERGE_ML_BASE_URL` |
| 11 | Service errors returned 500 | ✅ | Typed errors, RFC 9457 `ProblemDetail` with a stable `code` |
| 12 | Suggestions included the team | ✅ | Owner, members and pending invitees are excluded |
| 13 | Jenkins failed at stage 1 | ✅ | Replaced by GitHub Actions; the Jenkinsfile is archived in `docs/legacy/` |
| 14 | `npm run lint` failed | ✅ | Zero errors and zero warnings, enforced in CI |

## Medium

| # | Issue | Status | Notes |
|---|---|---|---|
| 15 | `jwt.expiration` ignored | ✅ | `CONVERGE_JWT_TTL` (default `24h`) |
| 16 | Admin redirect never fired | ✅ | |
| 17 | Explore type filter didn't match creation | ✅ | Both come from `/api/meta/taxonomy` |
| 18 | No way to join a discovered project | 🟡 | Owners can invite by e-mail and the `JOIN_REQUEST` type is handled end to end. **The "Request to join" endpoint and button are still to do** |
| 19 | Missing CRUD | 🟡 | Done: profile edit, skills edit, resume replace and re-parse, settings, account export and deletion. **Still to do:** edit, archive or delete a project; remove a member; leave a project |
| 20 | No parse status after registration | ✅ | `PENDING / PARSED / FAILED` with a reason; onboarding polls it |
| 21 | Auth hardening gaps | ✅ | Rate limiting, generic login error, password policy, stateless sessions, Swagger off in prod, exact CORS origins |
| 22 | First-registrant admin race | ✅ | Bootstrap only for a Microsoft-verified admin e-mail |
| 23 | WARN-level debug logs with resume content | ✅ | |
| 24 | Admin ZIP loaded every PDF into the heap | ✅ | Streamed, unique file names, audited |
| 25 | Raw thread for project sync | ✅ | Transactional outbox and worker |
| 26 | `createdAt` was really updated-at | ✅ | Separate `created_at` / `updated_at` (`timestamptz`) |
| 27 | No upload size limit | ✅ | 5 MB, PDF magic-byte check, both client and server |
| 28 | Dead code and unused config | ✅ | |
| 29 | Boot 4 vs springdoc 2.8 | ✅ | springdoc 3.x; `mvn verify` green |

## Low

| # | Issue | Status | Notes |
|---|---|---|---|
| 30 | `githubRepo` could be the string `"null"` | ✅ | Validated URL or null |
| 31 | Commas inside tags | ✅ | Tags split on comma and paste; stored as arrays |
| 32 | Free-form `visibility` / `type` | ✅ | Enums |
| 33 | Dashboard "View all" went to the wrong place | ✅ | `/projects/mine` |
| 34 | Duplicate skills as React keys | ✅ | Deduplicated |
| 35 | Repo hygiene | ✅ | See the root `.gitignore`; prototypes moved to `converge/research/` |

## Open work beyond this list

The improvement plan's remaining items are tracked separately. The main ones:

- peer rating submission;
- request to join;
- project edit, archive and delete;
- account security settings (change password, sign out everywhere);
- pgvector-backed matching and an offline evaluation harness;
- e-mail notifications.
