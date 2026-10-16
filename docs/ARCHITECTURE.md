# Architecture

Converge is three deployable services plus a browser app.

| Service | Tech | Owns | Talks to |
|---|---|---|---|
| Web app (`frontend/`) | React 19, TypeScript, Vite, TanStack Query | nothing (stateless) | Core API only |
| Core API (`backend/chatbot/`) | Spring Boot 4, Java 17, PostgreSQL, Flyway | accounts, profiles, resumes, projects, teams, notifications | Gemini, Microsoft Entra ID, Matching service |
| Matching service (`converge/`) | Django 5, DRF, NumPy/scikit-learn | its own copies of resume/project documents, embeddings, ratings | Gemini (embeddings) |

The browser never calls the matching service. The API is the only client of the matching service.
It authenticates with a shared `X-Service-Token`, and the matching service refuses every other
caller (except `/health`).

## Request flow and cross-cutting concerns

- **Auth.** The API issues its own HS256 JWT (24 h) after a password sign-in or after verifying
  a Microsoft ID token. Each request re-checks that the account exists, is not disabled, and that
  the token's version matches. Deleting an account therefore revokes its tokens immediately.
- **Errors.** Every API error is an RFC 9457 `application/problem+json` body with a stable `code`
  (e.g. `validation_failed`, `project_not_indexed`) and, for validation, an `errors` map. The web
  app maps `errors` onto form fields.
- **Correlation.** The web app sends an `X-Request-ID` per request. The API logs it, echoes it,
  and forwards it to the matching service, which logs it too.
- **Rate limiting.** `/auth/*` is throttled per client IP (in memory, per instance).

## Main flows

### Sign-up and resume parsing

```mermaid
sequenceDiagram
    participant W as Web app
    participant A as Core API
    participant G as Gemini
    participant M as Matching service
    W->>A: POST /auth/register (or /auth/microsoft with an ID token)
    A-->>W: token + account (newAccount=true) → onboarding
    W->>A: POST /api/me/resume (multipart PDF, ≤ 5 MB, magic bytes checked)
    A-->>W: 202, parseStatus=PENDING
    Note over A: after commit, on a bounded "resume-parse" pool
    A->>A: PDFBox text extraction
    A->>G: generateContent (schema-constrained JSON, key in header)
    G-->>A: structured resume
    A->>A: sanitise, store, parseStatus=PARSED (or FAILED + reason)
    A->>A: enqueue RESUME_UPSERT in ml_sync_tasks (same transaction)
    W->>A: polls GET /api/me while PENDING
    loop outbox worker, every few seconds
        A->>M: POST /api/resume/json/ (resume + platform reputation)
        M->>G: embed semantic text
        M-->>A: 201
    end
```

### Finding teammates

```mermaid
sequenceDiagram
    participant W as Web app (owner)
    participant A as Core API
    participant M as Matching service
    W->>A: GET /api/projects/{id}/suggestions?top=6
    A->>A: owner only; project ACTIVE
    A->>M: POST /api/project/match/{id}/?top=24
    M->>M: cosine gate → capability × trust scoring
    M-->>A: ranked resume ids + scores
    A->>A: drop owner, members, pending invitees, admins, disabled accounts
    A->>A: compute matched / missing skills
    A-->>W: suggestions (no e-mail addresses)
    W->>A: POST /api/projects/{id}/invites {userId}
```

If the project hasn't reached the matching service yet, the API answers `409 project_not_indexed`
and the web app offers a retry. If the matching service is down, it answers `503 ml_unavailable`.
Owners can always invite people by e-mail instead.

### Completing a project

`POST /api/projects/{id}/complete` (owner only) is idempotent. It marks the project `COMPLETED`,
creates one rating prompt per ordered pair of members, and re-syncs every member's resume, because
completed-project counts feed the trust score. Rating submission is not built yet. Prompts can be
dismissed.

## Data model (Core API)

```mermaid
erDiagram
    users ||--|| profiles : has
    users ||--|| user_settings : has
    profiles ||--o| resume_files : "PDF (separate table)"
    users ||--o{ projects : owns
    projects ||--o{ project_members : has
    users ||--o{ project_members : "is member"
    projects ||--o{ team_requests : has
    users ||--o{ team_requests : "target / requester / ratee"
    ml_sync_tasks }o..|| profiles : "RESUME_* (entity_id)"
    ml_sync_tasks }o..|| projects : "PROJECT_* (entity_id)"
    admin_audit_log }o..o| users : actor
```

- Every relationship is a foreign key by id (`ON DELETE CASCADE` where the child cannot outlive the parent).
- Enumerations are `varchar` with `CHECK` constraints mirroring the Java enums.
- Tags (skills, technologies, domains) are `text[]`.
- `profiles.id` is the matching service's `resume_id`. It must never be renumbered.
- `team_requests` keeps its history (`ACCEPTED`, `DECLINED`, …). A partial unique index prevents duplicate pending requests.
- `ml_sync_tasks` is a transactional outbox. Workers lease due rows with `FOR UPDATE SKIP LOCKED`, so several API instances can run safely.

Schema changes go through Flyway (`backend/chatbot/src/main/resources/db/migration`).
`V1__legacy_baseline.sql` reproduces the schema the pre-Flyway app created, so existing databases are
*baselined* at V1. `V2__normalize_schema.sql` migrates their data. Never edit an applied migration;
add a new one.

## The matching service's data

It keeps its own copies (`resume_json_store`, `project_json_store`), the embeddings
(`resume_embeddings`, `project_embeddings`, 768 floats stored as JSON) and peer ratings
(`ratings`). It can be rebuilt at any time from the API with *Settings → Admin → Resync everything*.

## Security model

| Data | Who can read it |
|---|---|
| Your account, settings, parsed resume | you |
| Your profile page | everyone signed in, or only people you're connected with (your setting) |
| Your e-mail on your profile | people you're connected with, if you allow it |
| Your resume PDF | you, people you're connected with, admins |
| A public project | everyone signed in |
| A private project | its members, people with a pending request for it, admins |

"Connected" means you share a project, or there's a pending invitation or join request between you.
Anything you may not see is reported as *not found* (404), so ids can't be probed. These rules are
enforced in `MemberService`, `ProjectAccess` and `RequestService`, and covered by
`AccessControlIntegrationTest`.

Admins are bootstrapped from `converge.admin.bootstrap-emails`, but only once that e-mail is
verified by Microsoft sign-in. Bulk resume export, admin promotion, ML resync and account deletion
are written to `admin_audit_log`.
