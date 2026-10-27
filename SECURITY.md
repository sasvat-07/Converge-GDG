# Security policy

## Reporting a vulnerability

Please **don't open a public issue**. Report it privately through
[GitHub Security Advisories](https://github.com/sasvat007/Converge-GDG/security/advisories/new),
or e-mail the maintainers. Include:

- what's affected;
- how to reproduce it;
- the impact you expect.

We aim to acknowledge reports within 3 working days and to fix confirmed high-severity issues
within 14 days. We'll credit you in the release notes unless you'd rather we didn't.

Converge stores students' resumes, so please don't access, download or keep other people's data
while testing. Use accounts you created.

## What's in place

- Access rules for profiles, resumes and private projects, with 404s for anything you may not see ([ARCHITECTURE.md](docs/ARCHITECTURE.md#security-model)), covered by automated tests.
- Short-lived, revocable tokens; mandatory strong signing secret; rate-limited sign-in; password policy.
- Microsoft ID tokens verified server-side (signature, audience, issuer, tenant); campus domain allow-list.
- The matching service only accepts the API's service token.
- Uploads: PDF magic-byte check, 5 MB limit; the AI parser treats resume text strictly as data.
- Strict CSP and security headers on the web app.
- CI: CodeQL, dependency review, Dependabot, Trivy (dependencies and images), gitleaks on new commits.
- Audit log for sensitive admin actions.

## Known historical exposure

Earlier commits contained Google API keys and a default JWT secret. They must be treated as
compromised and rotated before deploying; see [DEPLOYMENT.md](docs/DEPLOYMENT.md#before-the-first-production-deploy-rotate-secrets).
