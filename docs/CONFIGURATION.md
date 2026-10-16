# Configuration

Every environment-specific value comes from environment variables. `docker compose` reads them
from `.env` (see [`.env.example`](../.env.example)). Each service also has its own `.env.example`
for running it outside Docker.

## Core API (`backend/chatbot`)

Spring Boot binds `converge.*` properties from environment variables with relaxed names: drop the
dots and dashes, upper-case the words, separate them with `_`. For example, `converge.jwt.secret`
becomes `CONVERGE_JWT_SECRET`, and `converge.auth.allowed-email-domains` becomes
`CONVERGE_AUTH_ALLOWED_EMAIL_DOMAINS` (comma-separated for lists).

| Variable | Default | Notes |
|---|---|---|
| `SPRING_PROFILES_ACTIVE` | `dev` | `prod` in containers: hides Swagger, structured (ECS) JSON logs |
| `SPRING_DATASOURCE_URL` / `_USERNAME` / `_PASSWORD` | dev: `localhost:5432/converge_api`, `converge`/`converge` | |
| **`CONVERGE_JWT_SECRET`** | *required* | ≥ 32 characters; the app refuses to start otherwise. Changing it signs everyone out |
| `CONVERGE_JWT_TTL` | `24h` | |
| `CONVERGE_GEMINI_API_KEY` | empty | Empty disables parsing (uploads end as FAILED with a clear message) |
| `CONVERGE_GEMINI_MODEL` | `gemini-2.5-flash` | |
| `CONVERGE_GEMINI_BASE_URL` | Google | Pointed at a stub in end-to-end tests |
| `CONVERGE_ML_BASE_URL` | empty | Empty disables suggestions (503) and leaves sync tasks queued |
| `CONVERGE_ML_SERVICE_TOKEN` | empty | Must equal the matching service's `SERVICE_TOKEN` |
| `CONVERGE_ML_SYNC_INTERVAL` | `15s` | How often the outbox worker runs |
| `CONVERGE_CORS_ALLOWED_ORIGINS` | `http://localhost:5173` | Exact origins of the web app |
| `CONVERGE_AUTH_PASSWORD_LOGIN_ENABLED` | `true` | Set `false` to allow Microsoft sign-in only |
| `CONVERGE_AUTH_ALLOWED_EMAIL_DOMAINS` | empty (any) | e.g. `snuchennai.edu.in`; applies to every sign-up path |
| `CONVERGE_AUTH_MICROSOFT_ENABLED` | `false` | |
| `CONVERGE_AUTH_MICROSOFT_CLIENT_ID` | | App registration's *Application (client) ID* |
| `CONVERGE_AUTH_MICROSOFT_TENANT_ID` | `organizations` | Your directory (tenant) id for single-tenant sign-in |
| `CONVERGE_AUTH_MICROSOFT_ALLOWED_TENANT_IDS` | empty | Optional allow-list when using `organizations` |
| `CONVERGE_AUTH_RATE_LIMIT_AUTH_REQUESTS_PER_MINUTE` | `10` | Per client IP and endpoint |
| `CONVERGE_ADMIN_BOOTSTRAP_EMAILS` | empty | Promoted to ADMIN after signing in with Microsoft |
| `CONVERGE_ADMIN_ALLOW_UNVERIFIED_BOOTSTRAP` | `false` | Local/testing only |
| `CONVERGE_UPLOADS_MAX_RESUME_SIZE` | `5MB` | Keep in step with `spring.servlet.multipart.max-file-size` |
| `CONVERGE_OPENAPI_SERVER_URL` | `http://localhost:8080` | Shown in Swagger UI |

**Local runs outside Docker:** `set -a; source .env; set +a; ./mvnw spring-boot:run`. A
developer-local `src/main/resources/application.properties` is still read by your IDE, but it is
never packaged into the jar or image.

## Matching service (`converge`)

| Variable | Default | Notes |
|---|---|---|
| **`SECRET_KEY`** | *required* | Django secret |
| **`SERVICE_TOKEN`** | empty | Required in production: with no token, every request is refused unless `DEBUG=true` |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` | | PostgreSQL (`DB_ENGINE=sqlite` for tests) |
| `GEMINI_API_KEY` | empty | Needed when `EMBEDDING_BACKEND=google` |
| `EMBEDDING_BACKEND` | `google` | `fake` gives deterministic offline vectors |
| `EMBEDDING_MODEL` | `models/text-embedding-004` | |
| `DEBUG` | `false` | |
| `ALLOWED_HOSTS` | `localhost,127.0.0.1` | Comma-separated |
| `CORS_ALLOWED_ORIGINS` | empty | Browsers never need to call this service |
| `ADMIN_ENABLED` | `false` | Expose `/admin/` (keep it on a private network) |
| `LOG_LEVEL` | `INFO` | |

## Web app (`frontend`)

| Variable | When | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | build time, **required for production builds** | The API's URL, or `same-origin` when the API is served under the same host. Unset in `npm run dev` (Vite proxies `/api` and `/auth` to `:8080`) |

Microsoft sign-in needs no front-end configuration: the app reads it from `GET /auth/config`.

## Microsoft Entra ID (campus sign-in)

1. In the Azure portal, open **App registrations**, choose **New registration**, then **Single-page application**.
2. Add redirect URIs `https://<your web app>/blank.html` (and `http://localhost:5173/blank.html` for development).
3. Copy the *Application (client) ID* into `CONVERGE_AUTH_MICROSOFT_CLIENT_ID` and the *Directory (tenant) ID* into `CONVERGE_AUTH_MICROSOFT_TENANT_ID`.
4. Set `CONVERGE_AUTH_MICROSOFT_ENABLED=true` and `CONVERGE_AUTH_ALLOWED_EMAIL_DOMAINS=<your campus domain>`.
5. Optionally set `CONVERGE_AUTH_PASSWORD_LOGIN_ENABLED=false` to make Microsoft the only way in.

The API verifies every ID token itself: signature against the tenant's JWKS, expiry, audience, issuer and tenant.
