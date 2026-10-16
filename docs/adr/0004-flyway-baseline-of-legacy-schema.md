# 0004 — Adopt Flyway by baselining the legacy schema

**Status:** Accepted (2026-10)

**Context.** The schema was created by Hibernate `ddl-auto=update`: no migrations, e-mail strings
instead of foreign keys, CSV columns, string timestamps, duplicate rows. Production data must survive.

**Decision.**

- `V1__legacy_baseline.sql` reproduces the exact legacy schema (taken from a real database).
- Existing databases are baselined at V1 (`spring.flyway.baseline-on-migrate`).
- `V2__normalize_schema.sql` converts the data in place.
- Hibernate now only validates (`ddl-auto=validate`).
- `LegacyMigrationTest` restores a snapshot made by the old app and runs the real migrations.

**Consequences.** All schema changes are reviewed SQL. Applied migrations must never be edited.
