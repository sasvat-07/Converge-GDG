-- Normalises the legacy schema:
--   * cross-table references by user id (foreign keys) instead of e-mail strings
--   * real enums (CHECK constraints), timestamptz instead of ISO strings, text[] instead of CSV
--   * resume PDFs moved out of the hot profile row into resume_files
--   * team requests keep their history and can no longer be duplicated while pending
--   * new tables: user_settings, ml_sync_tasks (outbox), admin_audit_log
-- Rows that reference accounts which no longer exist are dropped, because they were unreachable.

CREATE FUNCTION pg_temp.to_ts(v text) RETURNS timestamptz
LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN
    IF v IS NULL OR btrim(v) = '' THEN
        RETURN NULL;
    END IF;
    RETURN v::timestamptz;
EXCEPTION WHEN others THEN
    RETURN NULL;
END
$$;

-- Legacy CSV columns, including the "[a, b]" shape the old API sometimes stored.
CREATE FUNCTION pg_temp.csv_to_array(v text) RETURNS text[]
LANGUAGE sql IMMUTABLE AS $$
    SELECT coalesce(array_agg(t ORDER BY ord) FILTER (WHERE t <> ''), '{}'::text[])
    FROM (
        SELECT btrim(btrim(x), '[] ') AS t, ord
        FROM unnest(string_to_array(coalesce(v, ''), ',')) WITH ORDINALITY AS u(x, ord)
    ) s
$$;

-- ---------------------------------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------------------------------
DELETE FROM users WHERE email IS NULL OR btrim(email) = '';

-- Lower-case e-mails unless that would collide with another account (left for manual review).
UPDATE users u SET email = lower(btrim(u.email))
WHERE NOT EXISTS (
    SELECT 1 FROM users o WHERE o.id <> u.id AND lower(btrim(o.email)) = lower(btrim(u.email))
);

ALTER TABLE users RENAME COLUMN password TO password_hash;
ALTER TABLE users RENAME CONSTRAINT uk6dotkott2kjsp8vw4d0m25fb7 TO users_email_key;
ALTER TABLE users ALTER COLUMN email TYPE varchar(320), ALTER COLUMN email SET NOT NULL;

UPDATE users SET role = CASE WHEN upper(btrim(coalesce(role, ''))) = 'ADMIN' THEN 'ADMIN' ELSE 'USER' END;
ALTER TABLE users
    ALTER COLUMN role TYPE varchar(20),
    ALTER COLUMN role SET DEFAULT 'USER',
    ALTER COLUMN role SET NOT NULL,
    ADD CONSTRAINT users_role_chk CHECK (role IN ('USER', 'ADMIN')),
    ADD COLUMN auth_provider varchar(20) NOT NULL DEFAULT 'PASSWORD'
        CONSTRAINT users_auth_provider_chk CHECK (auth_provider IN ('PASSWORD', 'MICROSOFT')),
    ADD COLUMN token_version integer NOT NULL DEFAULT 0,
    ADD COLUMN disabled boolean NOT NULL DEFAULT false,
    ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
    ADD COLUMN last_login_at timestamptz;

-- ---------------------------------------------------------------------------------------------
-- profiles (was: resume). Ids are preserved: the ML service keys embeddings on them.
-- ---------------------------------------------------------------------------------------------
ALTER TABLE resume RENAME TO profiles;
ALTER TABLE profiles RENAME CONSTRAINT resume_pkey TO profiles_pkey;
ALTER SEQUENCE resume_id_seq RENAME TO profiles_id_seq;

ALTER TABLE profiles ADD COLUMN user_id bigint;
UPDATE profiles p SET user_id = u.id FROM users u WHERE u.email = lower(btrim(p.email));
DELETE FROM profiles WHERE user_id IS NULL;
ALTER TABLE profiles
    ALTER COLUMN user_id SET NOT NULL,
    ADD CONSTRAINT profiles_user_id_key UNIQUE (user_id),
    ADD CONSTRAINT profiles_user_fk FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    DROP CONSTRAINT ukn8ekymyv031bp9vuagen8i8mp,
    DROP COLUMN email;

ALTER TABLE profiles RENAME COLUMN profile_json TO parsed_resume;

CREATE TABLE resume_files (
    profile_id   bigint PRIMARY KEY REFERENCES profiles (id) ON DELETE CASCADE,
    content      bytea        NOT NULL,
    filename     varchar(255),
    size_bytes   integer      NOT NULL,
    content_type varchar(100) NOT NULL DEFAULT 'application/pdf',
    uploaded_at  timestamptz  NOT NULL DEFAULT now()
);

INSERT INTO resume_files (profile_id, content, filename, size_bytes, uploaded_at)
SELECT id, resume_pdf, 'resume.pdf', octet_length(resume_pdf), coalesce(pg_temp.to_ts(created_at), now())
FROM profiles
WHERE resume_pdf IS NOT NULL AND octet_length(resume_pdf) > 0;

ALTER TABLE profiles DROP COLUMN resume_pdf;

-- An empty object meant "parsing failed or never ran".
UPDATE profiles SET parsed_resume = NULL WHERE parsed_resume = '{}'::jsonb;
-- Trust signals now come from platform history, never from what the LLM read in a resume.
UPDATE profiles SET parsed_resume = parsed_resume - 'reputation_signals'
WHERE parsed_resume ? 'reputation_signals';

ALTER TABLE profiles
    ADD COLUMN parse_status varchar(20) NOT NULL DEFAULT 'NONE'
        CONSTRAINT profiles_parse_status_chk CHECK (parse_status IN ('NONE', 'PENDING', 'PARSED', 'FAILED')),
    ADD COLUMN parse_error varchar(500),
    ADD COLUMN parsed_at timestamptz;

UPDATE profiles p SET
    parse_status = CASE
        WHEN p.parsed_resume IS NOT NULL THEN 'PARSED'
        WHEN EXISTS (SELECT 1 FROM resume_files f WHERE f.profile_id = p.id) THEN 'FAILED'
        ELSE 'NONE' END,
    parse_error = CASE
        WHEN p.parsed_resume IS NULL AND EXISTS (SELECT 1 FROM resume_files f WHERE f.profile_id = p.id)
            THEN 'Parsing did not complete. Run it again from Settings → Resume & skills.'
        END;

UPDATE profiles SET parsed_at = pg_temp.to_ts(created_at) WHERE parse_status = 'PARSED';

ALTER TABLE profiles
    ALTER COLUMN created_at TYPE timestamptz USING coalesce(pg_temp.to_ts(created_at), now()),
    ALTER COLUMN created_at SET DEFAULT now(),
    ADD COLUMN updated_at timestamptz;
UPDATE profiles SET updated_at = created_at;
ALTER TABLE profiles ALTER COLUMN updated_at SET NOT NULL, ALTER COLUMN updated_at SET DEFAULT now();

UPDATE profiles SET availability = CASE lower(btrim(availability))
    WHEN 'low' THEN 'LOW' WHEN 'medium' THEN 'MEDIUM' WHEN 'high' THEN 'HIGH' END;
ALTER TABLE profiles
    ALTER COLUMN availability TYPE varchar(20),
    ADD CONSTRAINT profiles_availability_chk CHECK (availability IN ('LOW', 'MEDIUM', 'HIGH')),
    ADD COLUMN bio varchar(500),
    ADD COLUMN github_url varchar(255),
    ADD COLUMN linkedin_url varchar(255),
    ADD COLUMN website_url varchar(255),
    ADD COLUMN avatar_color varchar(20);

-- Every account has exactly one profile.
INSERT INTO profiles (user_id, created_at, updated_at)
SELECT u.id, now(), now() FROM users u
WHERE NOT EXISTS (SELECT 1 FROM profiles p WHERE p.user_id = u.id);

UPDATE users u SET created_at = p.created_at FROM profiles p WHERE p.user_id = u.id;

-- ---------------------------------------------------------------------------------------------
-- user_settings
-- ---------------------------------------------------------------------------------------------
CREATE TABLE user_settings (
    user_id                 bigint PRIMARY KEY REFERENCES users (id) ON DELETE CASCADE,
    open_to_collaborate     boolean     NOT NULL DEFAULT false,
    profile_visibility      varchar(20) NOT NULL DEFAULT 'CAMPUS'
        CONSTRAINT user_settings_visibility_chk CHECK (profile_visibility IN ('TEAMMATES', 'CAMPUS')),
    show_email_to_teammates boolean     NOT NULL DEFAULT true,
    analytics_consent       boolean     NOT NULL DEFAULT false,
    notify_invites          boolean     NOT NULL DEFAULT true,
    notify_join_requests    boolean     NOT NULL DEFAULT true,
    notify_ratings          boolean     NOT NULL DEFAULT true,
    notify_project_updates  boolean     NOT NULL DEFAULT true,
    onboarding_dismissed    boolean     NOT NULL DEFAULT false,
    updated_at              timestamptz NOT NULL DEFAULT now()
);
INSERT INTO user_settings (user_id) SELECT id FROM users;

-- ---------------------------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------------------------
ALTER TABLE projects ADD COLUMN owner_id bigint;
UPDATE projects p SET owner_id = u.id FROM users u WHERE u.email = lower(btrim(p.email));
DELETE FROM projects WHERE owner_id IS NULL;
ALTER TABLE projects
    ALTER COLUMN owner_id SET NOT NULL,
    ADD CONSTRAINT projects_owner_fk FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE,
    DROP COLUMN email;

UPDATE projects SET project_type = CASE lower(btrim(project_type))
    WHEN 'software development' THEN 'SOFTWARE_DEVELOPMENT'
    WHEN 'web app' THEN 'WEB_APP'
    WHEN 'mobile app' THEN 'MOBILE_APP'
    WHEN 'data science' THEN 'DATA_SCIENCE'
    WHEN 'research' THEN 'RESEARCH'
    WHEN 'design' THEN 'DESIGN'
    WHEN 'hackathon' THEN 'HACKATHON'
    WHEN 'open source' THEN 'OPEN_SOURCE'
    WHEN 'open_source' THEN 'OPEN_SOURCE'
    WHEN 'startup' THEN 'STARTUP'
    ELSE 'OTHER' END;

-- Anything that was not exactly "public" was invisible before; keep it private.
UPDATE projects SET visibility = CASE WHEN lower(btrim(visibility)) = 'public' THEN 'PUBLIC' ELSE 'PRIVATE' END;
UPDATE projects SET status = CASE WHEN upper(btrim(coalesce(status, ''))) = 'COMPLETED' THEN 'COMPLETED' ELSE 'ACTIVE' END;
UPDATE projects SET github_repo = NULL WHERE btrim(coalesce(github_repo, '')) IN ('', 'null');

ALTER TABLE projects RENAME COLUMN domain TO domains;

ALTER TABLE projects
    ALTER COLUMN project_type TYPE varchar(40),
    ADD CONSTRAINT projects_type_chk CHECK (project_type IN (
        'SOFTWARE_DEVELOPMENT', 'WEB_APP', 'MOBILE_APP', 'DATA_SCIENCE', 'RESEARCH', 'DESIGN',
        'HACKATHON', 'OPEN_SOURCE', 'STARTUP', 'OTHER')),
    ALTER COLUMN visibility TYPE varchar(20),
    ADD CONSTRAINT projects_visibility_chk CHECK (visibility IN ('PUBLIC', 'PRIVATE')),
    ALTER COLUMN status SET NOT NULL,
    ADD CONSTRAINT projects_status_chk CHECK (status IN ('ACTIVE', 'COMPLETED', 'ARCHIVED')),
    ALTER COLUMN title TYPE varchar(200) USING left(title, 200),
    ALTER COLUMN required_skills TYPE text[] USING pg_temp.csv_to_array(required_skills),
    ALTER COLUMN preferred_technologies TYPE text[] USING pg_temp.csv_to_array(preferred_technologies),
    ALTER COLUMN domains TYPE text[] USING pg_temp.csv_to_array(domains),
    ALTER COLUMN created_at TYPE timestamptz USING coalesce(pg_temp.to_ts(created_at), now()),
    ADD COLUMN updated_at timestamptz,
    ADD COLUMN completed_at timestamptz;

UPDATE projects SET updated_at = created_at;
ALTER TABLE projects
    ALTER COLUMN required_skills SET DEFAULT '{}', ALTER COLUMN required_skills SET NOT NULL,
    ALTER COLUMN preferred_technologies SET DEFAULT '{}', ALTER COLUMN preferred_technologies SET NOT NULL,
    ALTER COLUMN domains SET DEFAULT '{}', ALTER COLUMN domains SET NOT NULL,
    ALTER COLUMN created_at SET DEFAULT now(), ALTER COLUMN created_at SET NOT NULL,
    ALTER COLUMN updated_at SET DEFAULT now(), ALTER COLUMN updated_at SET NOT NULL;

CREATE INDEX projects_owner_idx ON projects (owner_id);
CREATE INDEX projects_explore_idx ON projects (visibility, status, created_at DESC);

-- ---------------------------------------------------------------------------------------------
-- project_members (was: project_team)
-- ---------------------------------------------------------------------------------------------
CREATE TABLE project_members (
    id         bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    project_id bigint      NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    user_id    bigint      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role       varchar(20) NOT NULL DEFAULT 'MEMBER'
        CONSTRAINT project_members_role_chk CHECK (role IN ('OWNER', 'MEMBER')),
    joined_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT project_members_project_user_key UNIQUE (project_id, user_id)
);
CREATE INDEX project_members_user_idx ON project_members (user_id);

INSERT INTO project_members (project_id, user_id, role, joined_at)
SELECT DISTINCT ON (t.project_id, u.id)
       t.project_id, u.id,
       CASE WHEN u.id = p.owner_id THEN 'OWNER' ELSE 'MEMBER' END,
       coalesce(pg_temp.to_ts(t.added_at), now())
FROM project_team t
JOIN projects p ON p.id = t.project_id
JOIN users u ON u.email = lower(btrim(t.member_email))
ORDER BY t.project_id, u.id, t.id;

INSERT INTO project_members (project_id, user_id, role, joined_at)
SELECT p.id, p.owner_id, 'OWNER', p.created_at FROM projects p
ON CONFLICT (project_id, user_id) DO UPDATE SET role = 'OWNER';

DROP TABLE project_team;

-- ---------------------------------------------------------------------------------------------
-- team_requests (was: project_team_request)
-- ---------------------------------------------------------------------------------------------
CREATE TABLE team_requests (
    id           bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    project_id   bigint      NOT NULL REFERENCES projects (id) ON DELETE CASCADE,
    type         varchar(20) NOT NULL
        CONSTRAINT team_requests_type_chk CHECK (type IN ('INVITE', 'JOIN_REQUEST', 'RATING')),
    status       varchar(20) NOT NULL DEFAULT 'PENDING'
        CONSTRAINT team_requests_status_chk CHECK (status IN ('PENDING', 'ACCEPTED', 'DECLINED', 'CANCELLED', 'DONE')),
    requester_id bigint REFERENCES users (id) ON DELETE CASCADE,
    target_id    bigint      NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    ratee_id     bigint REFERENCES users (id) ON DELETE CASCADE,
    message      varchar(500),
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now()
);

INSERT INTO team_requests (project_id, type, status, requester_id, target_id, ratee_id, created_at, updated_at)
SELECT r.project_id,
       CASE WHEN r.type = 'RATING_REQUEST' THEN 'RATING' ELSE 'INVITE' END,
       CASE upper(btrim(r.status))
           WHEN 'PENDING' THEN 'PENDING'
           WHEN 'ACCEPTED' THEN 'ACCEPTED'
           WHEN 'REJECTED' THEN 'DECLINED'
           ELSE 'CANCELLED' END,
       req.id, tgt.id, rat.id,
       coalesce(pg_temp.to_ts(r.created_at), now()),
       coalesce(pg_temp.to_ts(r.updated_at), pg_temp.to_ts(r.created_at), now())
FROM project_team_request r
JOIN projects p ON p.id = r.project_id
JOIN users tgt ON tgt.email = lower(btrim(r.target_email))
LEFT JOIN users req ON req.email = lower(btrim(r.requester_email))
LEFT JOIN users rat ON rat.email = lower(btrim(r.ratee_email))
WHERE r.type IS DISTINCT FROM 'RATING_REQUEST' OR rat.id IS NOT NULL;

-- The legacy completion flow created duplicate rating prompts; keep the oldest of each.
DELETE FROM team_requests a USING team_requests b
WHERE a.status = 'PENDING' AND b.status = 'PENDING'
  AND a.project_id = b.project_id AND a.target_id = b.target_id AND a.type = b.type
  AND coalesce(a.ratee_id, 0) = coalesce(b.ratee_id, 0)
  AND a.id > b.id;
-- Invites to people who are already members can never be acted on.
UPDATE team_requests r SET status = 'CANCELLED'
WHERE r.type = 'INVITE' AND r.status = 'PENDING'
  AND EXISTS (SELECT 1 FROM project_members m WHERE m.project_id = r.project_id AND m.user_id = r.target_id);

CREATE UNIQUE INDEX team_requests_pending_ux
    ON team_requests (project_id, target_id, type, coalesce(ratee_id, 0)) WHERE status = 'PENDING';
CREATE INDEX team_requests_target_idx ON team_requests (target_id, status, created_at DESC);
CREATE INDEX team_requests_project_idx ON team_requests (project_id);

DROP TABLE project_team_request;

-- ---------------------------------------------------------------------------------------------
-- ML sync outbox: guarantees the ML store converges after downtime.
-- ---------------------------------------------------------------------------------------------
CREATE TABLE ml_sync_tasks (
    id              bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    kind            varchar(30) NOT NULL
        CONSTRAINT ml_sync_tasks_kind_chk CHECK (kind IN ('RESUME_UPSERT', 'RESUME_DELETE', 'PROJECT_UPSERT', 'PROJECT_DELETE')),
    entity_id       bigint      NOT NULL,
    attempts        integer     NOT NULL DEFAULT 0,
    next_attempt_at timestamptz NOT NULL DEFAULT now(),
    last_error      varchar(1000),
    created_at      timestamptz NOT NULL DEFAULT now(),
    processed_at    timestamptz
);
CREATE UNIQUE INDEX ml_sync_tasks_pending_ux ON ml_sync_tasks (kind, entity_id) WHERE processed_at IS NULL;
CREATE INDEX ml_sync_tasks_due_idx ON ml_sync_tasks (next_attempt_at) WHERE processed_at IS NULL;

-- Resync everything once so the ML store receives the corrected payloads.
INSERT INTO ml_sync_tasks (kind, entity_id) SELECT 'RESUME_UPSERT', id FROM profiles WHERE parse_status = 'PARSED';
INSERT INTO ml_sync_tasks (kind, entity_id) SELECT 'PROJECT_UPSERT', id FROM projects;

-- ---------------------------------------------------------------------------------------------
-- Audit log for sensitive admin actions (bulk resume export, role changes).
-- ---------------------------------------------------------------------------------------------
CREATE TABLE admin_audit_log (
    id         bigint GENERATED BY DEFAULT AS IDENTITY PRIMARY KEY,
    actor_id   bigint REFERENCES users (id) ON DELETE SET NULL,
    action     varchar(60) NOT NULL,
    details    jsonb,
    created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX admin_audit_log_created_idx ON admin_audit_log (created_at DESC);
