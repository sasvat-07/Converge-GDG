# 0001 — Keep the API and the matching service as separate services

**Status:** Accepted (2026-10)

**Context.** The Core API (Spring Boot) and the matching service (Django) were built by different
people in different languages. Merging them would mean rewriting the matching maths in Java, or
the API in Python.

**Decision.** Keep them separate, with a narrow, tested contract:

- the API is the matching service's only client, authenticated by a shared service token;
- payloads are defined as JSON Schemas in `contracts/` and validated by both test suites;
- the API never shares a database with the matching service.

**Consequences.** Two runtimes to deploy and patch. In exchange, each side can evolve on its own.
The matching service can be rebuilt from the API at any time (resync), so it holds no data of record.
