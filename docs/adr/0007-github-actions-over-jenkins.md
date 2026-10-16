# 0007 — Run CI/CD on GitHub Actions instead of Jenkins

**Status:** Accepted (2026-10)

**Context.** The Jenkins pipeline only built the API, and failed at its first stage (no database
for tests). Nobody maintained a Jenkins server.

**Decision.** Use GitHub Actions:

- path-filtered workflows per service;
- an end-to-end workflow on the compose stack;
- security scanning (CodeQL, dependency review, gitleaks on new commits, Trivy);
- Dependabot;
- image publishing to GHCR.

The old `Jenkinsfile` lives in `docs/legacy/` for reference.

**Consequences.** CI is free for this repository and runs on every pull request. Branch protection
should require the main checks (`scripts/protect-branches.sh`).
