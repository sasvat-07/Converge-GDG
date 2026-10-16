# Deployment

Converge runs as:

- **Web app on Vercel.** The Git integration builds `frontend/` on every push and gives each pull request a preview URL.
- **Core API and matching service as containers** wherever you host them, with a PostgreSQL server. Images are published to GHCR by [`release.yml`](../.github/workflows/release.yml):
  - `ghcr.io/sasvat007/converge-api`
  - `ghcr.io/sasvat007/converge-ml`

  Tags: `sha-<commit>` for every push to `master`, `latest` for the newest `master`, and `1.2.3` / `1.2` for release tags.

## Before the first production deploy: rotate secrets

A secret scan of the repository history (2026-10) found **Google API keys committed in earlier
commits** (`backend/chatbot/src/main/resources/application.properties` and
`converge/external/embed_*.py`), plus the previously hard-coded JWT fallback secret. Treat all of
these as public:

1. Revoke the old Gemini/Google API keys in Google AI Studio or Cloud Console, and create new ones.
2. Generate a new JWT secret: `openssl rand -base64 48`. This signs everyone out once.
3. Generate a service token for API ↔ ML: `openssl rand -hex 32`.
4. Change the database passwords that were committed in old compose files (`1234`, `your_password`).

Rewriting git history to remove the old keys is optional once they are revoked, and it needs
every collaborator to re-clone, so agree on it as a team first.

## Web app (Vercel)

Project settings:

- **Root directory:** `frontend`
- **Build command:** `npm run build`
- **Output directory:** `dist`
- **Environment variable:** `VITE_API_BASE_URL=https://<your API host>`. The build fails without it on purpose. Use a staging API for Preview deployments.

`frontend/vercel.json` adds the SPA rewrite and security headers (CSP, HSTS, `frame-ancestors 'none'`,
…). The CSP allows `connect-src https:`, so any HTTPS API host works. Tighten it to your exact API
host once it's stable.

Add the web app's origin(s) to the API's `CONVERGE_CORS_ALLOWED_ORIGINS`.

## API and matching service

Any Docker host works. A minimal production compose file:

```yaml
services:
  api:
    image: ghcr.io/sasvat007/converge-api:1.0.0
    env_file: api.env              # see docs/CONFIGURATION.md; SPRING_PROFILES_ACTIVE=prod
    ports: ["127.0.0.1:8080:8080"] # behind your TLS reverse proxy (Caddy, nginx, …)
    restart: unless-stopped
  ml:
    image: ghcr.io/sasvat007/converge-ml:1.0.0
    env_file: ml.env
    restart: unless-stopped        # no public port: only the API calls it
```

Put a TLS-terminating reverse proxy in front of the API. It must forward `X-Forwarded-For` and
`X-Forwarded-Proto`, because the API trusts them for client IPs (rate limiting) and redirects.

If the matching service runs on a different host:

- serve it over HTTPS only;
- set `SERVICE_TOKEN` on it and the same value in the API's `CONVERGE_ML_SERVICE_TOKEN`;
- ideally allow-list the API host's IP at the firewall.

The service refuses every request without the token.

### Database migrations

- **API:** Flyway runs automatically at startup. An existing pre-2026 database is baselined at V1 and migrated by V2: users and profiles linked by id, enums normalised, duplicate rating prompts removed, PDFs moved to their own table. **Take a backup first.** The migration is tested against a snapshot of a real legacy database (`LegacyMigrationTest`).
- **Matching service:** run `python manage.py migrate --noinput` once per release, before starting the new version (compose does this with the `ml-migrate` one-shot service).

After the first deploy of this version, open **Settings → Admin → Resync everything**. The API
sends every resume and project to the matching service in the new format; progress shows on the
same page.

### Health checks

- API: `GET /actuator/health` (and `/actuator/health/liveness`, `/actuator/health/readiness`)
- Matching service: `GET /health`, which returns 503 when its database is unreachable

Both images define a Docker `HEALTHCHECK`.

### Backups

Back up both databases (`converge_api`, `converge_ml`) nightly, e.g. with `pg_dump -Fc`, and keep
the copies off the server. Test a restore before you need one. The matching service's data can be
rebuilt from the API (*Resync everything*), so the API database is the one that matters.

## Releasing

1. Merge `develop` into `master`. CI must be green and an image is pushed as `sha-…`/`latest`.
2. Move the `Unreleased` section of `CHANGELOG.md` under a new version heading.
3. Tag the release: `git tag v1.2.3 && git push origin v1.2.3`. CI publishes `1.2.3` images and a GitHub Release with generated notes.
4. Deploy by changing the image tags on the server: `docker compose pull && docker compose up -d`.
5. Roll back by deploying the previous tag. Flyway migrations are forward-only, so restore the backup if a migration must be undone.
