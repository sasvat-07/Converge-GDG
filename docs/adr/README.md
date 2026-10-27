# Architecture decision records

Short records of decisions that shape the codebase: what was decided, why, and what it costs.
Add one when a choice would surprise a new contributor. Use the next number and keep them short.

| # | Decision | Status |
|---|---|---|
| [0001](0001-keep-three-services.md) | Keep the API and the matching service as separate services | Accepted |
| [0002](0002-tokens-in-local-storage-with-csp.md) | Keep bearer tokens in `localStorage`, protected by a strict CSP | Accepted |
| [0003](0003-resume-pdfs-in-postgres.md) | Store resume PDFs in PostgreSQL, in their own table | Accepted |
| [0004](0004-flyway-baseline-of-legacy-schema.md) | Adopt Flyway by baselining the legacy schema | Accepted |
| [0005](0005-transactional-outbox-for-ml-sync.md) | Sync the matching service through a transactional outbox | Accepted |
| [0006](0006-microsoft-sign-in-for-campus-accounts.md) | Use Microsoft Entra ID for campus sign-in, verified by the API | Accepted |
| [0007](0007-github-actions-over-jenkins.md) | Run CI/CD on GitHub Actions instead of Jenkins | Accepted |
