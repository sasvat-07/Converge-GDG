# Converge matching service

Django + DRF service that turns resumes and projects into embeddings and ranks candidates for a
project. Only the Converge API calls it; every endpoint except `/health` needs the shared service
token.

How the scoring works, with the actual weights: [docs/MATCHING.md](../docs/MATCHING.md).

## Run it

From the repository root, `docker compose up --build` starts it with Postgres, migrations and the API.

On its own:

```bash
python3.13 -m venv .venv && source .venv/bin/activate
pip install -r requirements-dev.txt
cp .env.example .env                  # set SECRET_KEY and SERVICE_TOKEN
set -a; source .env; set +a
python manage.py migrate
python manage.py runserver 8000
```

Set `EMBEDDING_BACKEND=fake` to work offline. It produces deterministic vectors without calling Google.

## Endpoints

All endpoints are called with the header `X-Service-Token: <SERVICE_TOKEN>`.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Liveness (no token) |
| GET | `/api/` | Service info |
| POST | `/api/resume/json/` | Store a user's parsed resume and embed it |
| DELETE | `/api/resume/{resume_id}/` | Forget a user (JSON, embedding, ratings) |
| POST | `/api/project/embed/` | Store a project and embed it |
| POST | `/api/project/match/{project_id}/?top=N` | Ranked candidates |
| DELETE | `/api/project/{project_id}/` | Forget a project |
| POST | `/api/ratings/submit/` | Record a peer rating |
| GET | `/api/ratings/user/{ratee_id}/` | A user's aggregate rating |

The request and response shapes are pinned by the JSON Schemas in [`contracts/`](../contracts), and
both services test against them.

## Layout

```
converge/    settings (12-factor, env-driven), service-token permission, request-ID logging
resumes/     resume JSON + embeddings
projects/    project JSON + embeddings, matching endpoint
ratings/     peer ratings, Bayesian aggregate
external/    scoring and embedding functions used by the endpoints
research/    old prototypes and experiments; not part of the image
tests/       pytest suite
```

## Tests and lint

```bash
pytest                 # uses converge.settings_test (SQLite, fake embeddings)
ruff check .
```

CI also runs the suite against Postgres.

## Container

`Dockerfile` is a slim Python 3.13 image running gunicorn as a non-root user. Migrations run as a
separate one-off container (`ml-migrate` in `compose.yml`), not on every start. `build.sh` is kept
for the current hosted deployment.
