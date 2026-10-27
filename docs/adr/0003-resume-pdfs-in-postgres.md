# 0003 — Store resume PDFs in PostgreSQL, in their own table

**Status:** Accepted (2026-10)

**Context.** PDFs were a `bytea` column on the profile row, so every profile query dragged the
file along. Object storage (S3/R2/MinIO) would scale further, but adds a service, credentials and
a second thing to back up.

**Decision.** Keep PDFs in PostgreSQL, in `resume_files` (one row per profile), loaded only when
downloaded or parsed. Uploads are capped at 5 MB.

**Consequences.** One backup covers everything; at campus scale (thousands of resumes) the size is
modest. If storage grows past a few GB, move `resume_files.content` to object storage behind the
same `ResumeFile` entity.
