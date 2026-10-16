# Converge API

Spring Boot service that owns accounts, profiles, resumes, projects, teams and requests. It parses
resumes with Gemini and keeps the matching service in sync through an outbox.

**Stack:** Java 17, Spring Boot 4, Spring Security (Nimbus JWT), JPA + Postgres, Flyway, springdoc,
Bucket4j, PDFBox.

## Run it

The easiest way is the whole stack from the repository root: `docker compose up --build`.

To run only the API against a local Postgres:

```bash
cp .env.example .env          # set CONVERGE_JWT_SECRET at least
set -a; source .env; set +a
./mvnw spring-boot:run
```

- API: <http://localhost:8080>
- Swagger UI (dev only): <http://localhost:8080/swagger-ui.html>
- Health: <http://localhost:8080/actuator/health>

Every setting is documented in [docs/CONFIGURATION.md](../../docs/CONFIGURATION.md).
`src/main/resources/application.properties` is git-ignored and **not packaged into the jar**; use
environment variables or `.env`.

## Code layout

```
dev/converge/api/
  auth/      sign-in (password + Microsoft), JWT, rate limiting, domain allow-list
  user/      users, settings, account export and deletion
  profile/   profiles, resume files, Gemini parsing, parse status
  project/   projects, members, access rules (ProjectAccess), suggestions
  request/   invites, join requests, rating prompts
  ml/        matching-service client, outbox and worker
  admin/     admin bootstrap, ML health and resync, resume export, audit log
  meta/      /api/meta/taxonomy (types, statuses, options shared with the web app)
  common/    errors (RFC 9457 ProblemDetail with a stable `code`), request IDs, paging
  config/    ConvergeProperties, security, OpenAPI
```

## Database

Flyway migrations live in `src/main/resources/db/migration`.

- `V1__legacy_baseline.sql` is the schema Hibernate created before migrations existed. Existing
  databases are baselined at version 1, so it only runs on fresh ones.
- `V2__normalize_schema.sql` moves to user IDs, foreign keys, enums, timestamps and the separate
  `resume_file` table.

Never edit an applied migration; add `V<n>__description.sql`. Hibernate runs with `ddl-auto=validate`.

## Tests

```bash
./mvnw verify      # unit, integration (Testcontainers Postgres + WireMock), JaCoCo ≥ 80 %
```

Docker must be running for Testcontainers. The suites cover:

- access rules for every endpoint;
- the legacy migration path;
- the API ↔ ML contracts;
- OpenAPI drift.

If you change an endpoint, regenerate the published spec and the web app's types:

```bash
./mvnw test -Dtest=OpenApiDriftTest -DupdateOpenApi=true
cd ../../frontend && npm run api:types
```

## Container

`Dockerfile` builds a jar on Temurin 17 and runs as a non-root user with a healthcheck.
CI publishes it to GHCR as `ghcr.io/sasvat007/converge-api`.
