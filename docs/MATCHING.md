# Matching model

This describes what `converge/external/match_users_to_projects.py` and `converge/projects/views.py`
actually compute. (`converge/research/MATCHING_ALGORITHM.md` documents an earlier prototype with
different weights. It is kept for history only.)

## Inputs

For each **resume** the API sends a document like this:

- **Skills and interests:** skill groups, interests, past projects, experience level, extracted
  by Gemini and editable by the member.
- **Profile:** name, year, department and availability, as entered by the member.
- **`reputation_signals`, from platform history:** `completed_projects` is the number of
  `COMPLETED` projects the member belonged to, and `dropped_projects` is 0 for now. LLM output is
  never used for these.

For each **project**: title, description, required skills, preferred technologies, domains, and
`project_type`, which is the engagement category from `ProjectType.mlCategory`:

| Product type (UI) | `project_type` sent |
|---|---|
| Research, Data Science / ML | `research` |
| Open Source | `open_source` |
| Startup | `startup` |
| Software Development, Web App, Mobile App, Design, Hackathon, Other | `hackathon` |

Unknown values are scored as `hackathon` and logged as a warning.

## Embeddings

Both documents are reduced to a short semantic text (skills, CS concepts, project descriptions,
interests / requirements, domains, type). That text is embedded into 768 dimensions with Google's
embedding model (`EMBEDDING_MODEL`, default `models/text-embedding-004`). With
`EMBEDDING_BACKEND=fake`, a deterministic hashed bag-of-words vector is used instead, for tests and
offline development.

## Phase 1: semantic gate

Cosine similarity *s* between project and resume embeddings:

| *s* | Result |
|---|---|
| < 0.30 | unrelated (rejected) |
| 0.30 – 0.35 | borderline (rejected) |
| 0.35 – 0.55 | meaningful (kept) |
| > 0.55 | strong (kept) |

If nobody passes, the best `top` candidates by similarity are kept anyway.

## Phase 2: scoring

**Capability** C (0–1):

    C = 0.45 · semantic + 0.35 · skills + 0.20 · experience

- `skills`: share of required skills the member lists, case-insensitive exact match (1.0 if the project lists none).
- `experience`: 1.0 if the member's overall level is one the project type prefers, 0.7 one level away, 0.3 otherwise.

| Type | Preferred levels |
|---|---|
| hackathon, open_source | beginner, intermediate |
| research, startup | intermediate, advanced |

**Trust** T (0–1):

    T = 0.55 · rating + 0.45 · reliability

- `rating`: Bayesian-smoothed peer rating normalised from 1–5 to 0–1. The prior is 3.5, worth 3 ratings, so new members start at 0.625.
- `reliability = γ · (0.7 · completion + 0.3 · availability) + (1 − γ) · 0.6`, with `γ = 1 − e^(−n/3)` for n finished-or-dropped projects. Availability maps low/medium/high to 0.3/0.6/1.0. A member with no history therefore sits at the prior 0.6.

**Final score**, with α per type (research 0.70, hackathon 0.65, startup 0.65, open_source 0.60):

    score = α · C + (1 − α) · T

## What the API adds

The API asks for 4× the requested number (at least 20, at most 100) and then:

- removes the owner, current members, people with a pending invitation, admins and disabled accounts;
- adds `matchedSkills` and `missingSkills` (required skills compared with the member's skills);
- flags `newMember` when the member has no ratings yet;
- never includes e-mail addresses.

## Known limitations

- Every match scans all stored embeddings in Python (fine for a campus; use pgvector beyond a few thousand members).
- Skill matching is exact after lower-casing ("ReactJS" ≠ "React"). The resume parser normalises common spellings, and members can edit their skills.
- Peer ratings are stored and smoothed, but the web app does not collect them yet.
