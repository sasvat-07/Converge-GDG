# Known Issues

Findings from a full read-through of the backend (Spring Boot) and frontend
(React + Vite) on 2026-09-08. Nothing here has been fixed — this is a triage
list only.

Verification notes: `tsc -b` passes cleanly; `npm run lint` fails (14 errors,
6 warnings). Maven was not available in the review environment, so the backend
items come from reading the source rather than from a build.

Paths are relative to this file's directory.

---

## Critical

### 1. The deployed frontend cannot reach the backend

`frontend/src/api/client.ts:32` hardcodes:

```ts
const BASE = "http://localhost:8080";
```

The env-var version (`import.meta.env.VITE_API_BASE_URL`) is commented out on
the line above. Every API call from the Vercel deployment therefore goes to the
*visitor's own* localhost. Confirmed present in the built bundle
(`frontend/dist/assets/index-DzRzSs5o.js` contains `http://localhost:8080`).

The backend CORS allowlist (`SecurityConfig.java:81`) lists the Vercel and
`sasvat.me` origins, so direct browser-to-backend calls are the intended
design — the base URL simply never got parameterised.

### 2. Hardcoded JWT signing secret as a fallback

`backend/chatbot/src/main/java/sasvar/example/chatbot/Utils/JwtUtils.java:17`
defaults `jwt.secret` to a literal value committed in the repo. Because
`application.properties` is gitignored, any deployment that forgets to set
`jwt.secret` silently signs tokens with a publicly-known secret — anyone can
forge a token for any email, including the admin account.

Fix direction: remove the default so startup fails loudly when unset.

### 3. IDOR — any logged-in user can read anyone's profile and resume

- `GET /api/profile/{id}` (`ChatBotController.java:261`) returns the full
  AI-parsed resume JSON for any profile ID, with no ownership or relationship
  check. The Swagger block on the method even documents a `403` that is never
  implemented.
- `GET /api/resume/download/{id}` (`ChatBotController.java:153`) returns the raw
  PDF for any profile ID.

IDs are sequential, so the entire resume corpus is enumerable from a normal
user account.

### 4. Private projects are not private

`GET /api/projects/{id}` (`ProjectController.java:322`) never checks
`visibility` or team membership, and it returns the teammate list including
emails. `/api/projects/explore` correctly filters to public projects, but the
detail endpoint hands out any project by ID.

`GET /api/projects/{id}/suggestions` (`ProjectController.java:358`) is likewise
unrestricted — any authenticated user can run ML matching against someone
else's project.

### 5. The rating feature is wired up but non-functional

Completing a project generates `RATING_REQUEST` rows, and the Notifications
page renders them with Accept/Reject buttons. But Accept calls the same
`acceptTeammateRequest` used for join requests
(`ProjectTeamService.java:120`), which does not branch on `type`:

- The rating request's `targetEmail` is the *rater*, who is already a row in
  `project_team`.
- Line 145 hits `existsByProjectIdAndMemberEmail` → deletes the request and
  throws `"User already a teammate"` → 500.
- The user sees "An unexpected error occurred", the card stays on screen
  (the optimistic removal only runs on success), and the request is gone after
  a reload.

Reject is the only action that works. Beyond that, the feature is incomplete:

- No rating-submission endpoint exists (all 15 mappings were enumerated).
- No rating entity or repository.
- No star/score input anywhere in the UI.
- `reputation_signals.average_rating` is never written, yet `trustScore` is
  displayed as a real percentage in the candidate modal.

### 6. `docker-compose up` cannot start the app

`backend/chatbot/docker-compose.yml` passes only `SPRING_DATASOURCE_*`.
`gemini.api.key` has no default (`ChatBotService.java:33`) and
`application.properties` is gitignored and absent from `src/main/resources/`,
so context startup fails on an unresolvable placeholder.

The `db` service also has no healthcheck, so `depends_on` does not wait for
Postgres to accept connections.

---

## High

### 7. `/api/upload` destroys existing resume data

`ChatBotService.java:250-251` sets `profileJson` and `resumePdf`
unconditionally:

- Upload with no `resumeText` → `profileJson` is overwritten with `"{}"`.
- Upload with no PDF → the stored PDF is nulled.

`updateResumeForEmail` guards this correctly (`if (resumePdf != null)`), so the
two write paths disagree. Latent today because no UI calls `/api/upload`, but
it is a data-loss bug the moment one does.

### 8. Duplicate rating requests, and completion is not idempotent

`ProjectTeamService.createRatingRequestsForProject` (lines 207-213) adds
`project.getEmail()` and then every `project_team` row — but the owner was
already inserted into `project_team` at creation
(`ProjectService.java:68-72`). The owner is counted twice, so the N x N loop
emits duplicates: an owner plus 2 members produces 10 requests instead of 6,
and each member receives two "rate the owner" cards.

Separately, `ProjectService.completeProject` (line 131) has no
"already COMPLETED" guard, so re-POSTing `/api/projects/{id}/complete`
regenerates the whole set again.

### 9. Gemini request body is hand-built by string concatenation

`ChatBotService.java:130` escapes only `\`, `"` and `\n`. PDFBox-extracted text
routinely contains `\r` and `\t`, which are illegal raw inside a JSON string —
the request becomes malformed, all 3 retries fail, and `convertJSON` silently
returns `"{}"`. The user ends up with an empty profile and no error surfaced
anywhere.

Fix direction: build the request body with `ObjectMapper`.

The response side is fragile too: `extractGeminiReply`
(`ChatBotService.java:527-531`) does `substring(7, len - 3)` on a ```` ```json ````
prefix without verifying a trailing fence, silently truncating 3 characters if
it is absent.

### 10. Two different hardcoded ML hosts, one an ephemeral ngrok URL

- `ChatBotService.java:388` and `:404` → `https://ml.nitilvijay.me`
- `ChatBotService.java:509` → `https://fundamentally-historiographic-leif.ngrok-free.dev`

That tunnel URL is almost certainly dead, so project embeddings are never
stored — which means teammate suggestions silently return nothing for every
newly created project. Both hosts belong in configuration properties.

### 11. Service errors return 500 instead of their documented status

`ProjectService` and `ProjectTeamService` throw bare `RuntimeException` for
`"Project not found"`, `"Only project owner can mark as completed"`,
`"Only the requested user can accept this request"`, and so on.

Only `createTeammateRequest` has string-matching translation in the controller
(`ProjectController.java:181-206`). Every other path falls through to
`GlobalExceptionHandler`'s catch-all (lines 64-68) →
`500 "An unexpected error occurred"`, contradicting the `@ApiResponses`
declared on `/complete`, `/accept` and `/reject`.

Fix direction: typed exceptions or `ResponseStatusException`. String-matching
on exception messages is fragile regardless.

### 12. Suggestions do not exclude people already on the team

`ChatBotService.getSuggestedTeammates` (line 399) filters out admins but not
the project owner, existing teammates, or users with a pending invite. The
owner can be suggested their own profile, and inviting an existing member
returns a 409.

### 13. Jenkins will fail at the first stage

- The pipeline runs `./mvnw clean package -DskipTests=false`, and the only test
  is `@SpringBootTest contextLoads()`
  (`backend/chatbot/src/test/java/sasvar/example/chatbot/ChatbotApplicationTests.java`).
  It boots the full context, requiring a live Postgres and `gemini.api.key` —
  neither exists in CI.
- The frontend is never built or linted by the pipeline.
- `dependency-check-maven` is not configured in `pom.xml`, and it now requires
  an NVD API key to be usable.
- The built image is never pushed; the `success` block claims "Image is ready
  for deployment" but nothing consumes it.

### 14. `npm run lint` fails

14 errors, 6 warnings:

- `@typescript-eslint/no-explicit-any` across 5 pages.
- `react-refresh/only-export-components` in all three contexts.
- A stale `eslint-disable` directive and a missing hook dependency in
  `frontend/src/context/AuthContext.tsx:133-136`.
- Missing `addToast` / `logout` hook dependencies in LoginPage,
  NotificationsPage, ProfilePage, ProjectDetailPage.

`tsc -b` passes cleanly.

---

## Medium

### 15. `jwt.expiration` in config is ignored

`backend/chatbot/src/main/resources/application-example.properties:24` sets
`jwt.expiration`, but the code reads `${jwt.expiration-ms:86400000}`. The
default happens to match, so there is no visible symptom — but changing the
documented property does nothing.

### 16. Admin login redirect never fires

`frontend/src/pages/LoginPage.tsx:85` checks `data.profile?.role`, but
`/auth/login` puts `role` at the *top level* of the response
(`AuthController.java:167`) and `buildProfileMap` does not include it
(lines 181-193). Admins land on `/dashboard`, then the Sidebar strips their nav
down to Profile only once `/api/profile` resolves — a confusing two-step.

Fix direction: read `data.role`.

### 17. Explore's type filter does not match the creation options

- `frontend/src/pages/ExplorePage.tsx:27` offers
  `Software Development / Research / Design / Other`.
- `CreateProjectPage` (lines 162-167) also offers `Data Science` and
  `Mobile App`.

Those projects are unreachable by filter, and "Other" matches nothing they are
tagged with. Both lists should derive from one shared constant.

### 18. There is no way to join a project you discover

Invitations are owner-initiated only, and the sole UI path is the ML suggestion
modal (`ProjectDetailPage.tsx:519-529`). `POST /api/projects/{id}/teammates`
accepts an arbitrary email, but no page exposes an input for it — so when the
ML service is down (see #10), an owner cannot add anyone at all.

Explore has no "request to join" action, and there is no corresponding backend
endpoint.

### 19. Missing CRUD across the board

No edit-project, delete-project, remove-teammate, leave-project, or rating
submission.

`PUT /api/resume/update` exists and works but has no UI — `updateResume`,
`uploadResume` and `getProfileById` in `frontend/src/api/client.ts` are all
unreferenced, so a user can never replace their resume after registering.

### 20. Registration finishes before parsing does, with no way to find out

`AuthController.register` (lines 109-116) saves `"{}"` and fires
`parseAndSaveResumeAsync` — the right call for responsiveness — but the
frontend never polls or refreshes. A new user sees "No resume data yet" on
their profile indefinitely until a manual reload.

Also, `sendResumeBestEffort(savedProfile)` at line 125 posts the empty `"{}"`
to the ML service, racing the async job's own `sendResumeJson`.

### 21. Auth hardening gaps

- Login distinguishes `"User not found"` from `"Password mismatch"`
  (`AuthController.java:157,160`) — user enumeration. Return one generic
  message.
- No rate limiting on `/auth/login`.
- No email-format or password-strength validation.
- No `SessionCreationPolicy.STATELESS` despite being a pure JWT API.
- Logout is client-side only; no token revocation.
- Swagger UI and `/v3/api-docs/**` are `permitAll` in production.
- CORS allows `https://*.vercel.app` and `https://*.ngrok-free.app` with
  `allowCredentials(true)` — any preview deployment or tunnel can call the API.
- `JwtFilter` (lines 41-45) uses `ifPresent`, so a token belonging to a deleted
  user still authenticates.

### 22. Admin promotion is a first-registrant race

`AuthController.java:98` grants the `admin` role to whoever registers with
`admin.email` first. Anyone who learns that address can claim the role before
the real admin signs up.

### 23. Debug logging at WARN level, including resume content

`ChatBotService.java:220-244` logs `[PDF-DEBUG]` lines at `warn` on every save,
including the first 20 characters of the parsed JSON. Should be `debug`, and
should not log profile content at all.

### 24. Admin ZIP export loads every PDF into heap

`AdminController.downloadAllResumes` (line 56) calls `findAll()` — fetching all
`BYTEA` columns — and builds the archive in a `ByteArrayOutputStream`, so peak
memory is roughly 2x the total corpus.

`sanitizeFilename` can also collide (`a_b@c.com` and `a@b_c.com` both become
`a_b_c.com`), which throws `ZipException: duplicate entry` → 500.

Fix direction: stream to the response, disambiguate filenames with the profile
ID.

### 25. Raw thread for project sync

`ProjectService.java:76-82` spawns `new Thread(...)` even though the app has
`@EnableAsync` and uses `@Async` elsewhere. Unbounded and inconsistent — should
be an `@Async` method.

### 26. `JsonData.createdAt` is really an updated-at

It is rewritten on every save (`ChatBotService.java:252` and `:320`), so the
original creation time is lost.

More broadly, all timestamps across the schema are `String` rather than
`Instant` / `timestamptz`, which rules out DB-level date ordering and
comparison.

### 27. No size limit on resume uploads

Base64 in a JSON body bypasses Tomcat's `maxPostSize`, and `RegisterPage`
(lines 73-80) validates only MIME type. A large PDF inflates ~33% in transit
and lands whole in heap and in a `BYTEA` column. Needs a client-side cap and a
server-side guard.

Minor related bug: the `file.type !== "application/pdf"` check rejects valid
PDFs in browsers that report an empty MIME type.

### 28. Dead code and unused config

- `ProjectTeamService.addTeammate` has no endpoint.
- `ProjectTeamRequestRepository.findByTargetEmailAndStatus` is unused;
  `listIncomingRequestsForCurrentUser` uses `findAllByTargetEmail` instead.
- `SecurityConfig` matches `/api/parse`, which does not exist.
- `ThemeContext.toggleTheme` is never called.

### 29. Spring Boot 4.0.1 + springdoc-openapi 2.8.5 may be incompatible

`backend/chatbot/pom.xml:95-99` — springdoc 2.x targets Spring Boot 3.x /
Spring Framework 6; Boot 4 ships Framework 7 and needs springdoc 3.x. This was
**not verified by building** (no Maven in the review environment), so treat it
as a risk to check first if the app fails to start.

`jjwt 0.11.5`'s `parserBuilder` / `SignatureAlgorithm` API is also long
deprecated (renamed in 0.12.x).

---

## Low

### 30. `githubRepo` can become the literal string `"null"`

`ProjectController.java:81` does
`String.valueOf(body.getOrDefault("githubRepo", ""))`, and `getOrDefault`
returns `null` (not the default) when the key is present with a JSON null. The
UI always sends a string, so only non-browser clients hit this.

### 31. Tag inputs accept commas inside a tag

Typing `AI, ML` then Enter creates one tag containing a comma, which corrupts
the comma-separated storage format used by `toCsv` and by every `.split(",")`
on the read side.

### 32. `visibility` and `type` are unvalidated free-form strings

A value other than `public` / `private` makes a project invisible in both
`/api/projects/explore` and `/api/projects`.

### 33. Dashboard "View all" goes to the wrong place

The link next to *Your Projects* navigates to `/explore`, which shows all
public projects rather than the user's own.

### 34. Duplicate skill names collide as React keys

`frontend/src/components/ProjectCard.tsx:109` and the tag lists use the skill
string as the `key`.

### 35. Repo hygiene

- Root `README.md` is empty (git log shows "Delete README.md content").
- `frontend/README.md` is still the stock Vite template.
- A stray `package-lock.json` sits in the Java backend
  (`backend/chatbot/package-lock.json`).
- `frontend/dashboard_redesign.png` is committed in the frontend root.
- Footer links ("Help Center", "Student Guidelines", "Privacy") are
  `href="#"` placeholders on both auth pages.

---

## Suggested order of attack

1. **#1** (localhost base URL) and **#2** (JWT secret default) — one-line
   changes with outsized impact.
2. **#3** and **#4** — the IDOR pair exposes every user's resume and every
   private project to any account.
3. **#5** — the largest genuinely unfinished feature: the notification
   plumbing exists, but the accept path, the submission endpoint, and the score
   storage do not.
4. **#6** and **#13** — nothing can be verified reproducibly until local Docker
   and CI actually boot the app.
