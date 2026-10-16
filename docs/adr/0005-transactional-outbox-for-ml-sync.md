# 0005 — Sync the matching service through a transactional outbox

**Status:** Accepted (2026-10)

**Context.** The API used to call the matching service inline (or on raw threads) and forget about
failures. If the matching service was down, its data silently drifted from the API's.

**Decision.** Every change that the matching service must learn about writes a row to
`ml_sync_tasks`, in the same transaction as the change. A scheduled worker delivers the tasks:

- it leases due rows with `FOR UPDATE SKIP LOCKED`, so several API instances are safe;
- it builds the payload from current data at delivery time;
- it retries with exponential backoff (30 s up to 6 h).

Deletes are tasks too, so account deletion reaches the matching service.

**Consequences.** Matching lags changes by a few seconds, and suggestions for a brand-new project
may briefly return `409 project_not_indexed`. Admins can see the backlog and force a full resync.
