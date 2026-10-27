# Changelog

All notable changes to Converge. The format follows [Keep a Changelog](https://keepachangelog.com/),
and versions follow [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.2.0] — 2026-10

A rebuild of the whole product around security, reliability and the core collaboration loop.

### Added
- Sign in with your campus Microsoft account; sign-up can be limited to your institution's e-mail domain.
- Onboarding: upload your resume, watch it being read, and review the skills we found.
- Settings: profile, resume and skills, appearance (theme, density, text size, reduced motion), notifications, privacy, data and account, and admin tools.
- Download all your data, or delete your account (team projects pass to a teammate).
- Explore: search, filters and pages, kept in the link so a search can be shared.
- *My projects*, a tabbed project page, invitations by e-mail, and a history of sent and answered requests.
- Teammate suggestions now show which required skills each person has or lacks.
- Command palette (Ctrl/⌘ + K), keyboard shortcuts, notification popover, collapsible sidebar, offline banner, feedback dialog.
- Landing, help, community guidelines and privacy pages.
- Admin: matching-service health and resync, audited resume export, audit log.

### Changed
- Resumes are uploaded as files (not base64), checked, and parsed in the background with a visible status and a clear reason when parsing fails.
- Project types, statuses and other options come from the API, so the web app and the matching service always agree.
- Trust scores use your track record on Converge, never figures the AI read from a resume.
- Every error from the API has a stable code and a readable message; form fields show their own errors.
- Accessibility: WCAG 2.2 AA checks pass on every page in both themes.

### Fixed
- The deployed web app called `localhost` instead of the API.
- Anyone signed in could read any resume or private project. Access is now restricted, with 404 for anything you may not see.
- The matching service accepted requests from anyone.
- Completing a project created duplicate rating prompts, and accepting a rating prompt tried to add you to the team and failed. Rating prompts can now be dismissed; submitting ratings comes in a later release.
- Suggestions included the owner and existing teammates.
- Many smaller issues listed in `KNOWN_ISSUES.md`.

### Security
- A strong JWT secret is mandatory; tokens are revocable; sign-in is rate limited; passwords are checked against a policy.
- The Gemini key is sent in a header, never in URLs.
- Dependencies are updated to patched releases (Spring Boot 4.0.8, Django 5.2.17, gunicorn 23, React Router 7.18).
- **Action required:** rotate the API keys found in old commits (see `docs/DEPLOYMENT.md`).

## [0.1.0] — 2026-03

First version: registration with resume parsing, projects, invitations and AI teammate suggestions.
