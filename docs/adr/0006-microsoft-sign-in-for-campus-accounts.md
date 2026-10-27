# 0006 — Use Microsoft Entra ID for campus sign-in, verified by the API

**Status:** Accepted (2026-10)

**Context.** Converge is meant to be campus-only, and the campus uses Microsoft 365 accounts.
Password accounts can't prove they belong to the institution.

**Decision.**

- The web app signs in with MSAL (popup) and sends the ID token to `POST /auth/microsoft`.
- The API verifies the token itself: tenant JWKS signature, expiry, audience = our client id, issuer of the token's tenant, and an optional tenant allow-list.
- The API enforces `allowed-email-domains` on every sign-up path, then issues its own token.
- Existing password accounts with the same e-mail are linked.
- Admin bootstrap requires this provider-verified e-mail.

**Consequences.** No session or cookies on the Microsoft side are needed after sign-in. Password
sign-in can be switched off (`CONVERGE_AUTH_PASSWORD_LOGIN_ENABLED=false`) once everyone has moved over.
