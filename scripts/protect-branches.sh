#!/usr/bin/env bash
# Applies the branch protection described in CONTRIBUTING.md to master and develop.
# Run it yourself once (needs admin rights on the repository):  gh auth login && ./scripts/protect-branches.sh
set -euo pipefail
REPO="${REPO:-sasvat007/Converge-GDG}"

for BRANCH in master develop; do
  echo "Protecting $REPO:$BRANCH"
  gh api --method PUT "repos/$REPO/branches/$BRANCH/protection" --input - <<JSON
{
  "required_status_checks": {
    "strict": true,
    "contexts": ["Lint, test and build", "Build and test", "Lint and test (postgres)", "Secret scan (new commits)"]
  },
  "enforce_admins": false,
  "required_pull_request_reviews": { "required_approving_review_count": 1, "dismiss_stale_reviews": true },
  "required_linear_history": true,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "restrictions": null
}
JSON
done
