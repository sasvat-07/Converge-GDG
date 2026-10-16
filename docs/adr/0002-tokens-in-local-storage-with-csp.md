# 0002 — Keep bearer tokens in localStorage, protected by a strict CSP

**Status:** Accepted (2026-10), revisit after launch

**Context.** The web app is on Vercel and the API is on a different host. httpOnly cookies would
remove the risk of an XSS bug stealing tokens, but they need the API and the app on the same site
(or careful `SameSite=None` cookies plus CSRF protection) and a refresh-token flow.

**Decision.** Keep the JWT in `localStorage` for now, and reduce XSS risk instead:

- a Content-Security-Policy with no inline-script exceptions (`script-src 'self'`; the theme boot script moved to its own file);
- `frame-ancestors 'none'`;
- React's default escaping, and no `dangerouslySetInnerHTML`;
- 24-hour tokens that can be revoked server-side (token version, account deletion).

**Consequences.** An XSS bug could still read the token for its lifetime. Revisit when the API and
web app share a parent domain (e.g. `api.converge.example` and `converge.example`). At that point,
move to httpOnly, `SameSite=Lax` cookies with short-lived access tokens.
