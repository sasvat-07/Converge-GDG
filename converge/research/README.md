# Research prototypes

Exploratory scripts from the early matching work. **None of this code runs in production**: the Django service only imports from `external/`.
The Docker image excludes this folder (see `.dockerignore`).

| File | What it was for |
|---|---|
| `matcher.py`, `MATCHING_ALGORITHM.md` | First six-signal matching prototype (weights 0.50/0.18/0.12/0.08/0.07/0.05). Superseded by the two-layer model in `external/match_users_to_projects.py`; see `docs/MATCHING.md` for what is actually implemented. |
| `rating.py` | File-based peer-rating prototype with rater-reliability coefficients. The production rating store is the `ratings` Django app. |
| `cluster_users.py`, `test_clustering.py` | HDBSCAN clustering of user embeddings (needs `pip install hdbscan`). Candidate basis for automatic team formation. |
| `ocr1.py`, `parse_resume.py`, `process_resume.py`, `batch_process_resumes.py` | Offline OCR → Gemma parsing → embedding pipeline that wrote JSON files. Production parsing happens in the Spring API. |
| `create_project.py`, `process_project.py`, `batch_process_projects.py`, `test_matching.sh`, `test_semantic.py` | File-based project ingestion and manual test drivers. |

Run them from `converge/` with `python -m research.<module>`. They need the extra packages listed at the top of each file, which are not in `requirements.txt`.
