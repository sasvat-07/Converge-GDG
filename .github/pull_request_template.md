## What and why

<!-- What does this change, and what problem does it solve? Link the issue: Closes #123 -->

## How to test

<!-- Steps a reviewer can follow. Screenshots for UI changes (light and dark). -->

## Checklist

- [ ] Tests added or updated (API: `./mvnw verify`, web: `npm test`, ML: `pytest`)
- [ ] API changed? `docs/api/openapi.json` regenerated and `npm run api:types` run
- [ ] API ↔ ML payload changed? `contracts/` schemas updated
- [ ] Database changed? New Flyway migration (never edit an applied one)
- [ ] UI changed? Checked keyboard use, screen-reader labels and both themes
- [ ] Docs updated (README, docs/, CHANGELOG under "Unreleased")
- [ ] No secrets, personal data or real resumes in the diff
