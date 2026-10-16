# Contributing to Converge

Thanks for helping! This page covers how we work. Setup is in the [README](README.md).

## Branches

- `master`: what's deployed. Protected; changes arrive only from `develop` or as hotfixes.
- `develop`: integration branch. Feature branches start here and merge back by pull request.
- Feature branches: `feat/<short-name>`, `fix/<short-name>`, `docs/…`, `chore/…`.

Run `scripts/protect-branches.sh` once (repository admin) to require reviews and green CI on
`master` and `develop`.

## Commits

We use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(api): add project archiving
fix(web): keep filters when paging Explore
test(ml): cover the semantic gate boundaries
docs: explain the outbox
```

The scope is optional: `api`, `web`, `ml`, `e2e`, `ci`, `docs`, `repo`. Explain *why* in the body when it isn't obvious.

## Before you open a pull request

| You changed… | Also do |
|---|---|
| Anything | Run the tests for that part (see README → *Running the tests*) |
| API endpoints or DTOs | `cd backend/chatbot && ./mvnw test -Dtest=OpenApiDriftTest -DupdateOpenApi=true`, then `cd frontend && npm run api:types`; commit both files |
| The database | Add a new Flyway migration `V<n>__what.sql`. Never edit an applied one. Run `./mvnw verify` |
| API ↔ ML payloads | Update `contracts/` and both sides' tests |
| UI | Check it with the keyboard only, in light and dark mode, and at phone width. `npm run lint` must pass with zero warnings |
| Configuration | Document it in `docs/CONFIGURATION.md` and the relevant `.env.example` |
| User-visible behaviour | Add a line under *Unreleased* in `CHANGELOG.md` |

Pull requests need one approving review and green checks. Keep them small: one concern per pull request.

## Code style

- **Java:** standard Spring style, records for DTOs, constructor injection, typed `ApiException`s instead of `RuntimeException`. Comments explain *why*, not *what*.
- **TypeScript:** ESLint (`npm run lint`, zero warnings). Use types generated from the OpenAPI spec, never `any`. Server state goes through TanStack Query hooks in `src/api/queries.ts`.
- **Python:** `ruff check .` (tab-indented, like the existing code).
- **CSS:** use the tokens in `src/styles/tokens.css`. If you need a new colour, add a token.

## Data and privacy

Never commit real resumes, real e-mail addresses, API keys or `.env` files. Test fixtures use made-up people.
