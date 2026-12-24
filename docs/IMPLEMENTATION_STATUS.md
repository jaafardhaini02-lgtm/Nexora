# Nexora implementation status

Updated: 2026-10-11

## Phase 0 — Repository and service audit

### Repository structure

- Existing app root: `my-website/`.
- Frontend: React entry point (`src/main.jsx`), the landing page in `src/App.jsx`, reusable components, contexts, services, and page modules.
- Backend: one Express entry point in `server.js`.
- Existing documentation: `docs/plan.md` and `src/notes`.
- No migrations, SQL schema snapshots, database policy definitions, storage rules, or trigger definitions are present in the repository.

### Frontend and dependencies

- `package.json` contains React 19, Vite 8, Express 5, `@supabase/supabase-js`, `cors`, and `dotenv`. No React routing dependency is declared; current routing is a small pathname switch in `App.jsx`.
- `main.jsx` mounts the app under `AuthProvider`.
- The landing page contains bilingual content and a search form, but submitting the form only scrolls to the opportunities section. The navbar uses anchors and language toggle state.
- Login and registration use Supabase Auth. The auth context restores a session and subscribes to Supabase auth events. Sign-out is available in the navbar.
- The current protected route checks for a session before rendering, but protected paths render an “unavailable” message rather than feature pages. There is no backend authorization yet.
- Existing page modules for jobs, companies, profile, applications, learning, projects, notifications, and admin are zero-byte stubs. Most service modules, language context, footer, language switcher, loading state, and error component are also empty.
- `App.css` contains auth-only styles. `index.css` remains close to the Vite starter and has OS dark-mode variables, but no theme preference control or persistence. The broader landing-page layout is not styled by the current app stylesheet.
- PowerShell's default text display rendered Arabic as mojibake during inspection. A Node UTF-8 source check found Arabic Unicode characters in the app, navbar, and auth pages; no copy correction was needed.

### Backend and Supabase configuration

- `server.js` loads dotenv and creates a Supabase client from `SUPABASE_URL` and `SUPABASE_ANON_KEY`.
- Existing routes are `GET /api/health` and `GET /api/supabase-test`. The latter reads up to one `skills.id`; it is not an auth check.
- No Express auth middleware, verified-token route, profile endpoint, role check, upload route, or other REST API is implemented.
- Environment variable names present in `.env`: `PORT`, `CLIENT_URL`, `SUPABASE_URL`, and `SUPABASE_ANON_KEY`. Values were not printed. Frontend variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are absent from that file. `.env.example` contains names only. `VITE_API_URL` is optional and defaults to the local Express origin. No service-role variable was found in the environment variable names or frontend source.
- `.gitignore` excludes `.env` files and common key files while allowing `.env.example`.

### Database, RLS, triggers, storage, and administrator

- The project plan lists 17 expected tables and describes them as RLS-enabled. It also flags possible course enrollment and lesson authorization trigger issues and possible project visibility policy issues. These are claims in `docs/plan.md`, not verified live database facts.
- The plan's claimed table inventory is: `users`, `profiles`, `roles`, `user_roles`, `companies`, `jobs`, `job_applications`, `job_skills`, `saved_jobs`, `skills`, `user_skills`, `courses`, `lessons`, `course_enrollments`, `lesson_progress`, `notifications`, and `user_projects`.
- A read-only request to the configured Supabase REST OpenAPI endpoint returned HTTP 401. Therefore live tables/columns, constraints, RLS policies, functions/triggers, Storage buckets/policies, data counts, and the existing administrator's Auth UID and role linkage could not be inspected.
- The project notes describe a `public.users` table and an administrator, but do not establish the live state. No database writes or policy changes were made during this audit.

### Existing functionality and security findings

- Existing Express health route and skills query are present in source; they have not yet been revalidated against the remote project.
- Auth calls use the browser Supabase client and anon key. This is appropriate for Supabase Auth and must remain governed by RLS.
- The server does not currently verify bearer tokens. Any future private API must derive identity from a verified token and authorize using trusted database state, never a client-supplied user ID or role.
- No CV upload or private file handling exists. Private CVs/projects must remain unavailable until bucket policies and ownership rules are verified.
- Registration does not pass a role and does not claim a profile row was created. Do not add profile linkage until the live schema and existing linkage are verified.
- Existing administrator access cannot be guaranteed by inspection of local files alone. Do not change roles or administrator linkage.
- The `returnTo` login redirect is constrained to same-origin URLs. Do not loosen this validation.

## Minimal-change implementation plan

1. Stabilize and verify auth and routing locally; preserve the valid UTF-8 Arabic copy; add not-found handling and shared bilingual/theme state while preserving the landing behavior.
2. Add verified-token Express middleware and safe `/api/me` behavior. Do not expose privileged keys or invent role/profile columns. Keep existing health and Supabase test routes.
3. Implement data-backed guest experiences only after the Supabase connection and relevant schema are available: public jobs must filter to published jobs and approved companies; courses must be published; empty/error states must be real.
4. Implement authenticated profile, skills, projects, saved jobs, applications, enrollment, progress, and notifications only against verified schema and existing RLS. Keep CV storage private and do not auto-apply.
5. Add company, instructor, and admin workflows only after verifying ownership policies, role linkage, triggers, and administrator mapping. Do not alter RLS or schema while that access is unavailable.
6. Run build, lint, backend/frontend smoke checks, then document which live auth/data/role flows still require valid Supabase configuration.

## Phase/task progress

- [x] Phase 0.1–0.3: repository, source, dependency, environment-name, route, and functionality audit.
- [x] Phase 0.4: attempted read-only Supabase schema inspection; HTTP 401 blocked inspection of live definitions.
- [ ] Phase 0.5: administrator linkage verification blocked by the same service access issue.
- [x] Phase 0.6: audit findings and safe implementation plan recorded here.
- [ ] Phase 1 onward: implementation and validation in progress.

## Checks

- Baseline build/lint: not run during the read-only inspection.
- Live Supabase schema access: blocked; endpoint returned HTTP 401.
- Database writes: none.
- RLS or storage policy changes: none.

## Blockers and manual configuration

- Restore/configure a valid Supabase project URL and public anon/publishable key in the local environment without sharing credentials in chat. The attempted endpoint request did not print either value.
- For live schema/RLS/trigger/administrator audit, provide a supported read-only database inspection path (for example an authorized Supabase MCP/session or a read-only SQL connection). Do not provide a service-role key in chat.
- Until those checks are possible, no database-dependent feature may be represented as verified or safe for production.

## Implementation work after the audit

### Completed local work

- Added `LanguageProvider` and `ThemeProvider` using the existing context folder; language and explicit theme preferences persist locally, and the initial theme follows the operating system preference.
- Added reusable language/theme controls to navigation and auth screens. Root `lang` and `dir` follow the selected language.
- Added responsive landing/auth shell styling, light/dark design tokens, visible keyboard focus, reduced-motion handling, and a bilingual not-found route. The existing landing content and search behavior remain; search is still not connected to real job data.
- Added a shared API request helper that can attach the current Supabase access token and a same-origin-configurable API URL.
- Added `GET /api/me`, which verifies bearer tokens through Supabase Auth and returns only the verified auth identity. It does not trust request IDs or roles and does not read guessed profile columns.
- CORS now accepts local development origins and exact configured `CLIENT_URL` origins while retaining the existing health and Supabase test routes.
- Updated the HTML title/description to Nexora.

### Validation performed

- `npm.cmd run build`: passed; Vite produced the production bundle.
- `npm.cmd run lint`: passed with no warnings after separating context hooks from provider modules.
- `node --check server.js`: passed.
- `git diff --check`: passed; Git emitted line-ending conversion notices only.
- Vite dev smoke check using Node `fetch`: `/`, `/login`, `/register`, and `/jobs` each returned the SPA document with HTTP 200. This verifies fallback delivery, not successful browser rendering or auth.
- Express smoke check on an isolated test port: `/api/health` returned `success: true`; unauthenticated `/api/me` returned HTTP 401.
- CORS smoke check: `http://localhost:5173` received an allowed origin header; an unrelated HTTPS origin received no allow-origin header.
- Existing `/api/supabase-test` returned HTTP 500 with current local configuration. A separate read-only schema request returned HTTP 401. No credentials or secret values were included in output.
- No user registration, sign-in, live authenticated token, database write, RLS check, upload, or administrator operation was performed.

### Phase/task progress after implementation

- [x] Phase 1.1–1.6: existing React/Express startup retained; environment example and browser client retained; auth/session UI and route guard are present; no protected content is rendered before session resolution.
- [x] Phase 1.7 (partial): verified-token `/api/me` added; role authorization remains blocked until the live role linkage can be inspected.
- [ ] Phase 1.8–1.10: profile linkage, administrator guarantee, valid auth/session/expiry tests blocked by unavailable Supabase configuration/schema access.
- [x] Phase 2.1–2.2 (partial): current shell, route fallback, persisted language/theme, and RTL/LTR switching implemented. Profile, skills, project CRUD/privacy, and page-level feature work remain blocked on verified schema/RLS.
- [ ] Phases 3–8: jobs, companies, applications, private CV handling, learning/progress, notifications, and admin workflows remain blocked pending successful schema/policy inspection. No guessed database queries or policy changes were added.
- [ ] Phases 9–10: visual shell and local validation improved; real data journeys, authorization matrix, CV privacy, responsive browser review, and release audit remain incomplete.

### Files changed after the audit

- `server.js`: CORS origin handling and verified `GET /api/me`.
- `src/services/api.js`: shared API request helper with optional session bearer token.
- `src/context/LanguageContext.jsx`, `src/context/language-context.js`, `src/context/ThemeContext.jsx`, `src/context/theme-context.js`: shared persisted preferences and hooks.
- `src/components/LanguageSwitcher.jsx`, `src/components/ThemeSwitcher.jsx`, `src/components/Navbar.jsx`: accessible preference controls.
- `src/App.jsx`, `src/App.css`, `src/index.css`, `src/main.jsx`, `src/pages/Login.jsx`, `src/pages/Register.jsx`: shell integration, responsive theme styling, and shared preferences.
- `index.html`: Nexora page title and description.
- No dependencies, SQL, migrations, database policies, storage objects, or admin linkage were changed.

### Remaining blockers

- The read-only schema endpoint returned HTTP 401 and the existing skills test endpoint returned HTTP 500. The precise cause is not established from these responses. Verify the local project URL/public-key configuration, then rerun the schema audit and inspect RLS/triggers/storage/admin linkage before implementing data-backed phases.
- The current Vite frontend variables are absent from `.env`; real browser auth remains unconfigured until they are added locally.
- Job search still only scrolls to the opportunities section. No search API or job page is claimed as implemented.

## Supabase configuration recheck (2026-10-11)

This section records the latest safe recheck and supersedes the earlier statement that the skills endpoint was still returning HTTP 500.

### Current configuration state (names only)

- Backend names used by `server.js`: `SUPABASE_URL` and `SUPABASE_ANON_KEY`. `dotenv` loads them from `my-website/.env`; both are present locally (values intentionally not inspected or printed). `SUPABASE_ANON_KEY` is the code's existing variable name; supply a Supabase **publishable/public key** here, not a secret or service-role key.
- Frontend names used by `src/services/supabase.js`: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Both are currently absent from local `.env`, so browser Supabase Auth remains unconfigured. Again, the `_ANON_KEY` variable name is legacy naming in this app; use the project's publishable/public key value.
- Optional backend settings: `PORT` (defaults to `3000`) and `CLIENT_URL` (comma-separated allowed production frontend origins; local Vite origins are already allowed).
- Optional frontend setting: `VITE_API_URL` (the API helper defaults to `http://localhost:3000` for local use).
- `.env.example` contains the names above with blank values only. No environment values were copied here.

### Where to obtain values

In the Supabase Dashboard, open the correct project and use **Connect** to copy its Project URL and publishable key. The Project URL is also available under Project Settings / API (Data API settings); publishable keys are under Project Settings / API Keys. The current Supabase docs recommend publishable keys for browser/low-privilege use and reserve secret keys for controlled server-only elevated operations. This app needs no elevated key for these checks. See [Supabase API URL and keys](https://supabase.com/docs/guides/api/creating-routes) and [Supabase key types](https://supabase.com/docs/guides/getting-started/api-keys).

### Safe local setup steps

1. In `my-website/.env`, set `SUPABASE_URL` to the Project URL and `SUPABASE_ANON_KEY` to the project's publishable/public key. Do not use `sb_secret_…`, `service_role`, or any elevated key.
2. Add `VITE_SUPABASE_URL` with the same Project URL and `VITE_SUPABASE_ANON_KEY` with the same publishable/public key. These frontend values are intentionally public and still rely on Supabase Auth/RLS for access control.
3. Keep `PORT` blank or set it to `3000`. For local development, leave `CLIENT_URL` and `VITE_API_URL` blank unless the app is hosted on a different local/API origin. Do not paste `.env` contents into chat or commit them.
4. Stop the running Vite and Express processes, then from `my-website` start two terminals: run `npm run server` in one and `npm run dev` in the other. Vite environment variables are read at startup, so restarting both ensures the frontend picks them up.
5. Check `http://localhost:3000/api/health` and `http://localhost:3000/api/supabase-test`, then try login/register in the browser. The `skills` probe is a read-only `SELECT id LIMIT 1`; an empty array is a successful query and does not indicate an error.

### Recheck result and actual error

- A direct attempt from the restricted command sandbox failed before any HTTP response with `TypeError: fetch failed`. It did not establish a Supabase HTTP/API error; the runtime's network access was blocked/restricted at that attempt.
- Repeating the same read-only query with permitted network access succeeded: Supabase returned no query error and zero rows. The running `/api/supabase-test` then returned HTTP 200 with `success: true` and an empty `data` array. Thus the earlier HTTP 500 is not reproducible with the current running backend/configuration. The actual cause of that historical 500 cannot be recovered from the current route because it returns only a generic response to clients and its earlier server log was not retained. Current code returns 500 only when the query returns an error or the request throws; do not infer a bad table/key from the historical status alone.
- `/api/health`: HTTP 200.
- `npm.cmd run build`: passed (Vite 8.3.1).
- `npm.cmd run lint`: passed (Oxlint, no diagnostics).
- No database writes, schema changes, policy changes, storage changes, or administrator changes were made.
- The live read-only query establishes that this backend URL/key combination can reach the `skills` endpoint. It does not verify the live schema inventory, RLS policies, Storage rules, administrator linkage, or browser authentication. Frontend `VITE_` variables still need local configuration before browser auth can be rechecked.

## Authentication and read-only schema checkpoint (2026-10-11)

This checkpoint supersedes earlier pending/missing-frontend-key notes where the state has since changed.

### Frontend configuration and auth checks

- Added the missing `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` locally by copying the existing backend Project URL/public key configuration in memory. Existing backend `.env` entries were left unchanged; no values were printed or committed. The key was checked locally by type only and is a publishable key, not a secret/service-role key.
- The frontend Supabase client is enabled after a fresh Vite build. `npm.cmd run build` passed, and `npm.cmd run lint` passed.
- A Node Supabase-client smoke check restored an empty session and received the `INITIAL_SESSION` event. This checks unauthenticated session initialization only; it is not a real browser or signed-in session test.
- Fresh Vite returned HTTP 200 for `/`, `/login`, `/register`, and `/profile`; auth-related transformed modules returned HTTP 200. These HTTP checks verify SPA/module delivery only, not that React rendered or route redirects executed in a browser.
- A controlled Express process from the current source returned `/api/health` HTTP 200, `/api/me` HTTP 401 without a bearer token, and `/api/supabase-test` HTTP 200 with zero returned skills rows when it had network access. Running the same source process in the restricted sandbox produced `/api/supabase-test` HTTP 500; its retained server log showed `TypeError: fetch failed`. Direct Supabase and the network-enabled local server succeeded, so that 500 was caused by sandbox outbound-network restrictions, not a demonstrated invalid key or failed database relation.
- No browser executable or Playwright/Puppeteer dependency is installed. A real positive registration, password login, restoration of an authenticated browser session, and sign-out could not be verified without a test account/session. No Auth account was created and no password was requested. The current source review shows the auth methods call Supabase Auth; the protected-route component waits while session loading, renders no protected children when there is no session, then redirects. Runtime browser behavior remains unverified.
- Source inspection found one shared browser Supabase client, backed by the publishable key. A local type-only check confirmed the configured value is `publishable`, and a byte comparison confirmed that value is in the expected browser bundle. The exact value was not output. No service-role/secret key value was present in the bundle.

### Read-only database/schema access

- Probed the 17 table names listed in `docs/plan.md` using `SELECT * LIMIT 0`; no rows were requested or returned. The public key received successful query metadata responses for `companies`, `jobs`, `job_skills`, `skills`, `courses`, and `lessons`; the other 11 names returned PostgreSQL code `42501`, permission denied for table. This identifies relation-level select access only; it does not establish table columns, row visibility, RLS policy definitions, or whether denial came from grants versus RLS.
- A read-only PostgREST OpenAPI request returned HTTP 401, so it did not provide schema definitions. No Supabase CLI, direct read-only SQL connection, or database MCP resource is available in this workspace. Therefore current columns/constraints, RLS expressions, triggers/functions, Storage rules, and administrator linkage remain unverified.
- No database or Auth writes were performed; no tables, data, RLS, triggers, Storage rules, or administrator access were changed.

### Current blocker and safe sequence

- Database-dependent feature phases remain blocked until a read-only SQL/catalog or authorized Supabase MCP inspection path is available. The REST probes above are not enough to safely implement against guessed columns or policies.
- Positive browser auth tests remain blocked by the lack of a browser runner and test-user session. The frontend variables are configured locally now; a user-owned test account can be tested manually in the browser without sharing credentials, or an authorized browser-test setup can be provided. Do not use or modify the administrator account for testing.
- Continue next with read-only schema/policy inspection, then positive browser auth tests, then data-dependent plan phases in order. Do not claim those phases complete based only on endpoint or build checks.

- Additional port check: the already-running process at `localhost:3000` returned HTTP 404 for `/api/me`, although the current `server.js` defines that route. A controlled instance of the current source on port `3001` returned the expected HTTP 401 without a bearer token. This suggests port 3000 may be serving a different/stale process (inference); restart the current `npm run server` process before relying on `/api/me` checks.

## Public job discovery implementation (2026-10-12)

### Completed

- Implemented the previously empty `src/services/jobs.js` with read-only public listing and detail queries. Both queries require `jobs.status = published` and an associated company `verification_status` of `approved` or `verified`; no client-supplied identity, privileged key, schema change, or RLS change is involved.
- Implemented `/jobs` listing and `/jobs/:id` detail pages with English/Arabic text, loading/error/empty states, keyword and location filtering, company/location/employment details, and the configured external application URL when present.
- Connected the landing search inputs to the public jobs listing using URL query parameters, and changed the navbar job link to `/jobs`.
- Added responsive listing and detail styles in `src/App.css`.

### Validation

- `npm.cmd run build`: passed; Vite built 78 modules.
- `npm.cmd run lint`: passed with no diagnostics.
- `git diff --check`: passed; only existing Git LF/CRLF conversion notices were reported.
- No browser rendering or live job query was performed in this task. The Supabase relationship embedding and returned row shape therefore still need runtime confirmation against the configured project. An empty live result should appear as the real empty state, not sample data.

### Files changed

- `src/services/jobs.js`: public, read-only Supabase query functions and visibility filters.
- `src/pages/Jobs.jsx`, `src/pages/JobDetails.jsx`: listing/detail screens.
- `src/App.jsx`, `src/components/Navbar.jsx`: job routes, search navigation, and direct navigation link.
- `src/App.css`: responsive job listing/detail styles.
- No database, Auth, RLS, storage, or administrator changes were made.

### Next work and blockers

- Validate the public jobs query in a browser against live data; current schema and policy definitions, application ownership, saved-job behavior, and administrator linkage remain unverified. Do not implement mutations, applications, or employer workflows until the relevant live schema and RLS behavior are inspected.

## Job listing review and follow-up (2026-10-12)

- Reviewed the public query and page behavior. The existing plan documents `jobs.status`, `jobs.expires_at`, `companies.verification_status`, and a jobs-to-companies relationship, and requires published jobs from approved/verified companies. The query already applied the published and company-status filters; it was missing the expiry cutoff. Added `expires_at IS NULL OR expires_at > current time` to both listing and detail queries.
- Extracted keyword/location matching to `src/utils/jobFilters.js`, included associated company names in keyword matches, and changed the listing keyword label to match supported behavior. Skill-name matching is not claimed.
- Tried read-only REST shape probes for job, profile, skills, user-skills, projects, saved-jobs, and applications. Every request failed before receiving an HTTP response (`TypeError` network failure), so this environment cannot verify live columns, foreign-key embedding, or RLS policies. Filters and columns remain based on the documented plan and are not live-schema verified.
- Route smoke checks: `/jobs`, `/jobs/example`, and a filtered `/jobs?keyword=engineer&location=Beirut` each returned the SPA document with HTTP 200; transformed Jobs and JobDetails modules returned HTTP 200. This confirms route/module delivery, not browser rendering or live Supabase behavior.
- Search helper assertions passed for company-name keyword matching, combined keyword/location matching, and a non-matching location.
- `npm.cmd run build`: passed (81 modules). `npm.cmd run lint`: one profile dependency warning, fixed in the next profile task check. No database, RLS, storage, or administrator changes.

## Profile page implementation (2026-10-12)

- Replaced the profile placeholder with a protected, bilingual profile editor for display name, avatar URL, bio, country, city, and preferred language. Added a signed-in navbar link.
- Added own-profile read/upsert helpers in `src/services/profiles.js`. The user ID comes from the verified Supabase Auth session (`user.id`); no role or identity is taken from form input. The fields used match the profile shape documented in `docs/plan.md` (`profiles.id` is the Auth UUID). No schema or RLS changes were made.
- Live schema and RLS checks are still blocked by the environment's pre-response network failure. The UI reports a useful error if the documented shape or existing policies do not allow the operation; no authenticated write was attempted.
- `/profile` SPA delivery and transformed page/service modules returned HTTP 200. `npm.cmd run build` passed (81 modules); `npm.cmd run lint` passed without diagnostics; `git diff --check` passed with line-ending notices.
- Real authenticated profile load/save and cross-user RLS behavior remain unverified. Do not treat the documented shape as a live catalog inspection.

## Skills and proficiency implementation (2026-10-12)

- Implemented the protected `/skills` page and service for catalog browsing, adding/removing the signed-in user's skill links, and changing proficiency. Catalog and link records are read separately and joined by the documented IDs, avoiding reliance on an unverified PostgREST relationship name.
- Uses the documented `skills(id,name,category)` and `user_skills(user_id,skill_id,proficiency)` fields. The page marks every listed value as self-reported; it does not claim verification because the documented schema has no verification field. Proficiency choices are `beginner`, `intermediate`, and `advanced`; actual database constraints could not be inspected, so the existing RLS/constraints remain authoritative and failures are shown to the user.
- All mutations use the Auth session's user UUID and include that owner in filters/inserts. No admin or RLS policy changes were made. Live signed-in permission and write checks remain blocked by network access and absence of a test session.
- `/skills` and its transformed page/service modules returned HTTP 200. `npm.cmd run build` passed (83 modules), `npm.cmd run lint` passed without diagnostics, and `git diff --check` passed with line-ending notices.

## Live public job schema verification (2026-10-12)

- A read-only zero-row field probe against Supabase confirmed `jobs.id`, `company_id`, `title`, `description`, `employment_type`, `workplace_type`, `currency`, `application_url`, `status`, `published_at`, `expires_at`, `created_at`, `updated_at`, `city`, and `country`; `companies.id`, `name`, and `verification_status` were also accepted by the API.
- The live `jobs` table does not have `location` or `salary`; the initial plan's shape was not exact. Updated cards, detail pages, and location search to compose location from `city` and `country`. Salary was not used by the UI or query logic.
- The exact nested relation query and filters (`status=published`, company `verification_status IN (approved, verified)`, and `expires_at IS NULL OR expires_at > now`) returned HTTP 200 with `limit=0`. The `companies` and `jobs` public queries currently return zero visible rows, so no real matching record or observed approval-status value exists to confirm which status is populated. The accepted/verified values follow the project plan; this remains a data-level verification limit.
- The public filter helper assertions passed for company-name keyword matching, city/country matching, combined filters, and no-match behavior. Vite returned HTTP 200 for `/jobs`, `/jobs/example`, filtered `/jobs`, `/profile`, and `/skills`. Build and lint passed after corrections.
- Zero-row probes for `profiles`, `user_skills`, `user_projects`, `saved_jobs`, and `job_applications` returned HTTP 401 permission denied with the publishable key. This does not distinguish grants from RLS, and no authenticated session or SQL/catalog inspection is available. The profile and skills implementations rely only on field names documented in the plan and remain unverified against live catalog/policies. Project visibility, saved jobs, and applications are not implemented because their actual policies/ownership behavior cannot be confirmed; in particular, the plan already flags project visibility RLS as a risk. No writes, migrations, or RLS changes were made during these schema probes.

## Final validation and remaining data-bound work (2026-10-12)

- Corrected the public job UI to use the live `city`/`country` fields and removed the unsupported skill-search promise from the landing keyword placeholder. A repeated exact read-only REST query of nested company filtering plus expiry/published filters returned HTTP 200 with zero rows.
- Local Vite delivery checks returned HTTP 200 for `/jobs`, `/jobs/example`, filtered `/jobs`, `/profile`, and `/skills`. Search assertions passed for city/country formatting, company keyword matching, combined filters, and no-match behavior. These checks do not exercise a browser render or authenticated database operation.
- Final `npm.cmd run build`: passed (83 modules). Final `npm.cmd run lint`: passed without diagnostics. `git diff --check`: passed with Git line-ending conversion notices only.
- Follow-up in `src/services/skills.js`: update/delete now request the affected own skill row and report a failure if RLS filters the operation to zero rows. The catalog is fetched once and reused when associating names. No runtime writes were attempted.
- Projects, saved jobs, and applications remain blocked: publishable-key zero-row schema probes received HTTP 401 for these private relations, and no authenticated test user or policy/catalog inspection path is available. `user_projects` is especially gated because its visibility RLS was flagged for audit. Do not add those data operations or claim private/public isolation until the existing policies are verified.

## Public company directory (2026-10-12)

- Implemented `/companies` and `/companies/:id` as read-only public pages. The service selects only the verified public fields and always filters `verification_status` to `approved` or `verified`; owner identifiers are not requested. Website links are restricted to HTTP(S).
- Live zero-row probes confirmed the selected company columns and the approval-filter query shape. The combined company list query returned HTTP 200 with zero rows. No company records/status values are currently visible, so there is no real result to validate the detail view or confirm which approval value is populated.
- Updated navbar links to open `/companies` and `/learning` directly instead of pointing to landing-page anchors.
- `/companies`, `/companies/example`, and transformed page/service modules returned HTTP 200. Build passed (86 modules), lint passed without diagnostics, and diff check passed with line-ending notices. No company mutation, schema, policy, or admin changes were made.

## Public course and lesson browsing (2026-10-12)

- Implemented `/learning` for published courses and `/learning/:id` for course details and lessons, with English/Arabic copy, local title/description search, loading/error/empty states, and lessons sorted by their documented `position` field.
- Uses a narrow public projection for courses and lessons. Course details are queried only when `courses.status = published`; resource links are limited to HTTP(S) and lesson content renders as text, not HTML. No enrollment, progress, or instructor mutations were added.
- Live zero-row probes confirmed the selected course and lesson fields, nested `courses -> lessons` relation, and `status=published` query shape; request returned HTTP 200 with zero rows. Therefore there is no live course/lesson content to test, and no published status value is currently observed. Enrollment and progress tables remain private and unverified.
- Navbar now opens public `/learning` and `/companies` routes. Vite returned HTTP 200 for the public list/detail paths and transformed page/service modules. Build passed (89 modules), lint passed without diagnostics, and diff check passed with line-ending notices. No database writes, RLS changes, schema changes, or administrator changes were made.

## Private schema, account testing, and independent phase progress (2026-10-12)

### Inspection and test blockers

- Read-only REST probes for `profiles`, `user_skills`, `user_projects`, `saved_jobs`, and `job_applications` return HTTP 401 permission denied with the publishable key, even with `limit=0`. That response does not reveal column definitions or distinguish API grants from RLS. No private rows were read and no writes were attempted.
- The Supabase integration needed for authorized catalog and RLS-policy inspection is available in this workspace but is not connected. A connection option was surfaced. Until it is connected or a read-only SQL/catalog session is provided, the exact `profiles`/`user_skills` schema and the `user_projects` visibility policies remain unknown.
- Positive profile/skill edits cannot be tested: no normal user-owned test session is available. Playwright/Puppeteer are absent. Isolated headless Chrome and Edge attempts both exited during GPU initialization under this environment before producing a DOM. Do not count the Vite HTTP checks as browser UI or authenticated tests; no account was created and no credentials were requested.
- Consequently, the profile and skills CRUD code is still based on the documented plan fields and has not passed live authenticated tests. Projects CRUD remains intentionally unimplemented because private visibility cannot be guaranteed without inspecting its policy. Saved jobs, applications, course enrollment/progress, and company/instructor mutations remain gated by the same missing schema/permission evidence.

### Independent public work completed

- Public company directory and published-course/lesson pages are implemented and their narrow read-only query shapes were accepted by the live API. Their public relations currently return zero rows. No private schema was inferred for these pages.
- Landing feature cards now link to `/jobs`, `/learning`, and `/profile`; navbar company and learning links now use the corresponding routes.
- Final local checks after these changes: `npm.cmd run build` passed (89 modules); `npm.cmd run lint` passed without diagnostics; Vite route requests for `/`, `/jobs`, `/companies`, and `/learning` returned HTTP 200; `git diff --check` passed with line-ending conversion notices. No browser render, Auth write, project/application/saved-job write, schema change, RLS change, or administrator change occurred.

## Landing page localization and navigation follow-up (2026-10-12)

- Completed Arabic/English copy for the landing page's experience/category labels, illustration status, connection-status section, and empty connection state. The default connection message now follows the selected language. The previously present global language context sets the document `lang` and `dir`; page-level RTL/LTR remains in place.
- Added useful bilingual home, jobs, and learning links to protected placeholder routes so visitors can navigate back to implemented pages. The profile, skills, jobs, companies, and learning pages remain implemented as recorded above; no private-schema dependent feature was added.
- Supabase integration state was rechecked through plugin management: the Supabase connector is available/enabled, but `installed: false`; there is no connected Supabase MCP resource/tool in this workspace. The earlier surfacing was an availability suggestion, not an authenticated connection. Do not treat it as schema or policy evidence.
- Safest inspection path: connect an authorized Supabase project session and use a dedicated database role restricted to `CONNECT`, schema `USAGE`, and `SELECT` on catalog metadata (`information_schema`, `pg_catalog`, and RLS policy views such as `pg_policies`). Run read-only `SELECT` queries to inspect columns, foreign keys, triggers, and policy expressions. Confirm the role cannot write, alter schema, change roles, or bypass RLS. Do not use a service-role key or production owner credentials, and do not grant public access to enable inspection. An administrator can instead export the relevant metadata/policy definitions through an authorized read-only process.
- Verification this turn: `npm.cmd run build` passed (89 modules); `npm.cmd run lint` passed without diagnostics. Authenticated browser actions and live user-owned data remain untested as stated above. No database operation, schema/RLS permission change, or administrator change was made. Git diff inspection was unavailable because this workspace directory is not a Git worktree.

## Visual design system and page polish (2026-10-12)

- Reworked shared light/dark design tokens around warm ivory surfaces, deep evergreen text, evergreen primary actions, muted sage surfaces, restrained bronze secondary accents, and explicit error/success colors. Updated button hierarchy, field focus states, borders, shadows, alert/empty states, card spacing, and smaller-screen layouts. Added matching RTL typography adjustments.
- Replaced the landing-page CSS mountain illustration with an editorial photograph from photographer Vitaly Gariev's Unsplash page. The page identifies it as free to use under the Unsplash License; attribution is linked in the hero. It loads from the stable `images.unsplash.com` CDN with a restrained CSS fallback and removes a failed image from the layout. Direct download to a local asset was blocked by this environment's network policy, so CDN delivery has not been verified here. The generated synthetic-person image considered during design was discarded and is not in the project.
- Company listing/job/detail cards render a real `logo_url` from the existing public company projection when present, with a company-name initial fallback and graceful handling of failed image loads. The profile editor previews only the user's own saved/entered `avatar_url` and shows their name initial when absent or unavailable. No logos or profile photos were invented.
- Refined job/company/course cards, job/company detail headers, course hierarchy, auth/profile forms, secondary buttons, status badges, and alert states as one system. Course cards remain typographic because the verified public course projection has no cover-image field; no unrelated or fabricated course image was assigned. No data or query shape changed.
- Browser rendering was not available: Playwright/Puppeteer packages and browser commands are absent in the workspace, and earlier headless Chrome/Edge attempts failed at GPU initialization (documented above). The generated photo preview was visually inspected, but it was discarded in favor of the licensed real photo. Live CDN rendering and authenticated profile data were not visually tested. Vite route/module smoke checks returned HTTP 200 for `/`, jobs list/detail, company list/detail, learning list/detail, login, register, profile, skills, and the relevant source modules.
- Final verification: `npm.cmd run build` passed (90 modules) and `npm.cmd run lint` passed without diagnostics. Public API rows remain empty as documented above, so populated cards and real company logos were not observed against live records. RLS, permissions, administrator access, and database data were unchanged.
- Image references: [Unsplash photo page and author](https://unsplash.com/photos/woman-working-on-laptop-at-office-desk-xzgsTWQ28hE); [Unsplash License](https://unsplash.com/license).

## Reference-led visual follow-up (2026-10-12)

- Read `docs/plan.md` and the implementation history before editing. The supplied HTML and its screenshots were treated as visual references only; their sample jobs, company marks, people, and metrics were not copied into Nexora.
- Reworked `/jobs` into a photo-backed blue search header, floating keyword/location form, data-derived employment/workplace filters, and responsive list/detail workspace. Search continues to use `filterPublicJobs` over the real published jobs query, and company identity is rendered from the returned public company relation with the existing logo/initial fallback. No listing or enum values are fabricated.
- Added editorial photo headers for jobs, companies, and learning. The homepage retains its existing editorial hero. These images are decorative context and do not link or redirect. Failed image loads remove only the image; CSS-backed surfaces remain. Actual company logos and the profile editor's own avatar remain data-driven. Course cards remain text-led because the verified public course projection has no cover-image field; assigning the same stock photo to every course would imply content the database does not provide.
- Added/adjusted the visual styles for the new layouts and set the logout action to `#B42318`, with a pale red hover background. The button still calls the existing Supabase `signOut()` flow through `AuthContext`; no authentication logic was replaced.
- Image sources: homepage photo by Vitaly Gariev ([photo page](https://unsplash.com/photos/woman-working-on-laptop-at-office-desk-xzgsTWQ28hE)); jobs team-work photo by Annie Spratt ([photo page](https://unsplash.com/photos/group-of-people-using-laptop-computer-QckxruozjRg)); learning desk photo by Yen Vu ([photo page](https://unsplash.com/photos/desk-with-open-book-laptop-and-study-materials-HNjWq8WPyoY)); company office photo by blue sky ([photo page](https://unsplash.com/photos/modern-office-interior-with-cubicles-and-workstations-IHUzuqnK87g)). Each photo page indicates use under the Unsplash License ([license](https://unsplash.com/license)). The environment could not reach `images.unsplash.com`, so CDN delivery and rendered crops were not verified; fallback behavior is implemented but was not browser-exercised.
- Confirmed the admin dashboard component is empty and the `/admin-dashboard` route only has the generic authenticated placeholder; no role-mapping query/check or admin API is present. Auth account and role mapping cannot be inspected through the current connected tools/authorized session. No dashboard or health panel with guessed permissions was added. No account, role, Supabase policy, data, or server permission was changed. A real protected dashboard remains blocked until existing role mapping and allowed health data are verified read-only.
- Checks: `npm.cmd run build` passed (91 modules); `npm.cmd run lint` passed without diagnostics. Local Vite SPA requests for `/`, jobs list/detail, companies list/detail, learning list/detail, profile, skills, login, registration, and admin-dashboard all returned HTTP 200. This verifies route fallback/module delivery only, not rendered UI or authorization. No browser executable or Playwright/Puppeteer package is available. No authenticated user session was available; logout, profile editing, and other protected actions were not run against a real account. CDN request failed due network restriction.
- This follow-up supersedes the prior visual-system entry's green palette description: shared design tokens are now the plan/reference blue palette with the existing coordinated light/dark token sets. No Supabase data or RLS was altered.

## Feature-by-feature audit and safe data-surface reduction (2026-10-13)

- Read `docs/plan.md`, the current implementation history, the frontend routes/services/pages, auth and language/theme contexts, `server.js`, API client, package scripts, and `.env.example`. The detailed audit is in [CURRENT_AUDIT.md](CURRENT_AUDIT.md). The file documents current code, live evidence recorded in prior status entries, and what remains unverified; it does not treat plan-listed database fields/policies as live schema evidence.
- Confirmed the Express API currently exposes only `GET /api/health` (static API liveness), `GET /api/me` (Bearer token verified with Supabase Auth; returns caller id/email/created time), and `GET /api/supabase-test` (read-only `skills.id` probe, returns one selected identifier). No feature write API, role authorization, rate limiter, upload handler, or admin endpoint exists. Frontend data services use the one browser Supabase anon client directly and rely on database permissions/RLS; no server key is used in client source. `.env` was not opened. The only repository search for a service-role variable name was in `src/notes`, as a warning not to place it in React.
- Confirmed Auth sign-up, password login, session restoration/listening, logout, and loading-gated protected routes exist in code. None has been run with a real user this audit. Registration trigger/profile linkage is unknown. The guard checks authentication only and must not be used as company/instructor/admin authorization.
- Confirmed zero-byte stubs: Applications page/service, Saved Jobs page, My Learning, Notifications page/service, Projects, Company Dashboard, Company Jobs, and Admin Dashboard. Several paths render a generic authenticated unavailable message. No private-table CRUD was added because the relevant schemas and RLS policies cannot be inspected. In particular, project privacy and admin role mapping remain blocking security dependencies.
- Supabase MCP/tool/resource discovery returned no connected Supabase session or schema templates. Prior recorded REST probes to private relations returned HTTP 401, which does not distinguish missing grants from RLS. Public job/company/course/lesson probes were previously accepted with zero rows. No database writes or permission changes were made; no administrator Auth account or role linkage was modified.
- Safe implementation: narrowed the public jobs selection from `*, companies!inner(*)` to the actual fields used by job cards/details/search plus the nested company id, name, logo, and verification status. The published-company approval and expiry filters are unchanged. A direct read-only zero-row query using the narrowed projection failed at the fetch/network layer, so this exact projection still needs live validation.
- Added a bilingual Supabase Auth password reset request and new-password route, linked from login. It uses `resetPasswordForEmail` with a same-origin callback and `updateUser` only after a session exists. It does not write application tables. Build/lint passed; no reset email was sent and no password was changed. Manual validation requires an authorized test account, configured Auth email delivery, and the callback URL allowed in Supabase settings.
- Actual checks this run: `npm.cmd run build` passed (92 modules); `npm.cmd run lint` passed without diagnostics. Express started from the existing local environment without printing secret values. `GET /api/health` returned HTTP 200 and `success:true`; unauthenticated `GET /api/me` returned HTTP 401; read-only `GET /api/supabase-test` returned HTTP 200 and `success:true` (response data was not printed). A separate direct Supabase REST client query failed with `TypeError: fetch failed`; this is recorded as network failure, not schema rejection. The temporary local API process was stopped afterward. No automated test script or browser automation package is configured, so no authenticated journey, rendered UI, role-denial, or cross-user policy test was run.
- Next safe work depends on authorized read-only catalog/policy inspection and a normal user-owned test session. Verify profile and skill schemas/RLS, Auth signup triggers, all private relation policies, and roles/user_roles mapping before activating application, saved-job, project, enrollment/progress, notification, company-owner, or administrator routes. Preserve current RLS and data while doing so.

## Live Supabase schema and permission inspection step (2026-10-13)

- Reviewed `docs/CURRENT_AUDIT.md` and this status history before inspection. Confirmed again that no Supabase MCP tool, project resource, or catalog session is connected. Plugin discovery found the Supabase plugin but verified `installed: false`; it advertises write-capable operations, so it was not connected or invoked. `.env` remains unread. No project data, permissions, policies, triggers, or administrator mapping was changed.
- Added [SUPABASE_READ_ONLY_INSPECTION.md](SUPABASE_READ_ONLY_INSPECTION.md), with read-only catalog queries for columns/types/defaults, constraints/FKs, indexes, RLS enabled/forced state, policy expressions, grants, and triggers (including Auth user triggers); a feature-by-feature verification matrix; admin identity safety instructions; and the recommended implementation order. Every current field expectation is labeled as source-code or plan evidence, not assumed live schema.
- Actual live verified schema/policy facts remain limited to the prior accepted public job/company/course/lesson query shapes and the read-only skills API probe. The narrowed job projection was not verified because its direct request failed at the network layer. Private-table `401` responses do not disclose column names or prove the reason for denial. No actual RLS expression, private-table constraint/index, trigger body, storage policy, role mapping, or admin assignment has been verified.
- Manual access required: use the correct Supabase project's Dashboard SQL Editor for the `BEGIN TRANSACTION READ ONLY` catalog queries in the new guide, or a connected database role restricted to read-only catalog/policy access. For actual Auth-to-role mapping, inspect the existing Auth user privately in Authentication → Users, then join only after confirming the live key columns. Do not share credentials/`.env`, modify policies, run migrations, or change the administrator assignment. For write-policy behavior, use a separate staging project with disposable records; no production record writes are part of this inspection step.
- Safe implementation order is recorded in the guide: verify identity/profile/skills first; then jobs/company ownership and saved jobs; applications and private CV storage; learning enrollment/progress and triggers; notifications; private/public project policies; finally company admin workflows and the existing admin mapping.
- This was a documentation-only update. `npm.cmd run build` passed (92 modules); `npm.cmd run lint` passed without diagnostics. No frontend/backend code or database operation was performed.

## Core functionality continuation (2026-10-13)

- Reviewed the current audit/status and actual React route/service and Express endpoint code. Registration, login/session restoration/logout/password recovery, own-profile editing, own-skill CRUD, public job/company/course browsing, and an external job application link exist in source. Profile/skill writes remain only partially verified; public data currently has no populated records in recorded probes. The Applications, Saved Jobs, My Learning, Notifications, Projects, Company Dashboard/Jobs, and Admin Dashboard pages/services are empty stubs or unavailable route placeholders. Express still has only health, verified caller identity, and a read-only skills probe; it has no feature mutation or role-based endpoints.
- Implemented one safe core-path fix in `src/pages/JobDetails.jsx`: external `application_url` values are now parsed and rendered only for HTTP/HTTPS URLs without embedded user/password credentials; the new-tab link declares `noopener noreferrer`. This preserves external application behavior and the stored value, without touching database schema or permissions. It does not implement application submission/history or claim a successful application.
- No other feature was started because the next writes require exact live table keys and RLS rules that are still unavailable, and inventing them could expose applicant/profile/project data. No database or Auth account operation occurred.
- Per request, final acceptance tests/build/lint were not started. The change has not been browser-tested; deployment and visual changes remain deferred.

## Internal job applications implementation attempt (2026-10-13)

- Rechecked `src/pages/JobDetails.jsx`, `src/App.jsx`, the Supabase service modules, Express `server.js`, and the existing application notes before changing anything. Job details currently provide only a guarded external application link. `/applications` remains a protected unavailable placeholder; `src/services/applications.js` and `src/pages/Applications.jsx` are empty. Express has no application endpoint.
- The existing inspection record reports that a read-only request against `job_applications` returned HTTP 401. There is no checked-in schema/policy snapshot or authorized live metadata session. Therefore the table's actual columns, applicant-to-auth identity mapping, foreign keys, uniqueness rule, status constraint, grants, RLS expressions, and relevant triggers remain unverified.
- No application submission/history/withdrawal or employer review code was added. In particular, no insert payload, duplicate check, withdrawal update, or status list was guessed. The documented target statuses (`submitted`, `reviewed`, `shortlisted`, `accepted`, `rejected`, `withdrawn`) must be confirmed against the live constraint before use. Applicant immutability, employer company scope, and administrator permissions cannot be guaranteed from the current evidence.
- Resume handling is also blocked: there is no verified private storage bucket/object policy or evidence that `resume_url` is an existing application column. A URL field alone would not establish that the resume is private.
- To resume safely, obtain authorized read-only metadata for `job_applications`: exact columns/types/defaults/nullability, PK/FKs, unique/check constraints and indexes; all table grants and RLS policy expressions for SELECT/INSERT/UPDATE/DELETE; relevant triggers/functions; and the Auth UUID mapping for applicant ownership. Also inspect the resume bucket and Storage object policies if resume URLs are intended. Confirm that applicant INSERT is own-user-only and constrained to an eligible published job at an approved company, applicant SELECT is own-row-only, applicant UPDATE is limited to an approved withdrawal transition, employer review is limited to its company, and existing admin access remains intact. No database changes are requested for this inspection.
- Only documentation was updated for this attempt. No database, policy, trigger, Auth account, or application record was modified. No acceptance tests, build, lint, or deployment were run, as requested.

## Internal applications wired to manually verified Supabase rules (2026-10-13)

- For this implementation, used the user's manually verified schema and policy results: `job_applications` has `id, job_id, applicant_id, cover_letter, resume_url, status, applied_at, updated_at`; cover letter and resume URL are nullable; applicant FK targets `auth.users(id)`, job FK targets `jobs(id)`, `(job_id, applicant_id)` is unique, and allowed statuses are `submitted`, `reviewed`, `shortlisted`, `accepted`, `rejected`, `withdrawn`. The user also reports applicant/company/admin policies, `nexora_admin_all`, the applicant withdrawal policy, and the corrected `nexora_protect_application_v1` trigger are present. These are user-provided manual verification facts; this workspace did not independently connect to Supabase.
- Added `src/services/applications.js`: it calls Supabase Auth `getUser()` internally for the current identity; the UI cannot supply an applicant ID. Reads are scoped by that authenticated ID. Submission rechecks the job through the existing public query (published, approved/verified company, not expired), writes status `submitted`, nullable cover letter, and `resume_url: null`; the database unique constraint remains the concurrent duplicate guard. Applicant withdrawal updates only the caller's own application to the allowed `withdrawn` status and relies on the reported RLS policy and protection trigger for authoritative transition/company/admin enforcement.
- Wired an internal application form into `JobDetails.jsx`, including duplicate lookup, cover letter, optional resume messaging, loading/error/success states, sign-in return path, and retaining the guarded external application link. Added the protected `/applications` page with real Supabase history, all six status labels, loading/error/empty states, and withdrawal action. Added signed-in navbar navigation and restrained styles.
- No SQL, RLS, trigger, storage, admin account, or database record was changed. No file upload or public resume handling was added. Express was not changed because the existing browser session and RLS are the verified path and no application API exists.
- Not verified in a live browser/account: successful insert, duplicate response under RLS, history relation projection, withdrawal allowed/denied states, and confirmation that employer review and admin access remain unchanged end-to-end. No final acceptance suite or deployment was run. The user requested those checks for a later phase.
- Local checks after the implementation: `npm.cmd run build` passed (94 modules; Vite reports the existing bundle exceeds its 500 kB advisory threshold); `npm.cmd run lint` passed without diagnostics; `git diff --check` passed (only Git line-ending notices). These checks do not verify Supabase behavior or authenticated flows.

## Saved jobs implementation (2026-10-13)

- Reviewed the existing job listing cards, `JobDetails.jsx`, routing, Supabase client, and service/page inventory. No saved-job service or UI existed; `SavedJobs.jsx` was an empty stub and `/saved-jobs` showed the generic unavailable route. The user supplied the manually verified table and composite primary key `(user_id, job_id)` for this task.
- Added `src/services/savedJobs.js` for caller-owned list/check/insert/delete operations. Every operation retrieves the current Supabase Auth user internally and scopes rows with that UID; no user ID is accepted from UI inputs. Add uses a normal INSERT (no upsert/update-policy assumption) and treats a duplicate primary-key conflict as an already-saved success. Existing RLS remains authoritative; no database or policy changes were made.
- Added save/remove controls to job result cards and job detail, with saved-state loading, busy/error states, and an auth-required redirect. Added the protected `/saved-jobs` page; it lists current public job details from the existing published/approved job query and allows removing saved rows whose job is no longer publicly listed. Added signed-in navbar navigation and a bilingual login notice when a protected page redirects because a session is missing/expired.
- No mock rows, file storage, Express endpoints, database edits, RLS edits, or administrator changes were added. The user provided the primary key fact, but the `user_id` FK target and effective RLS expressions were not independently inspected here.
- `npm.cmd run build` and `npm.cmd run lint` passed; no final acceptance tests, browser tests, authenticated save/remove operations, live RLS checks, or deployment were performed. Those live behaviors remain unverified.

## Learning enrollment and progress implementation review (2026-10-13)

- Reviewed the existing `courses.js`, `Learning.jsx`, `CourseDetails.jsx`, empty `MyLearning.jsx`, Supabase client, auth/session route handling, and current route table. Public course and lesson reads already use the existing `courses.status = 'published'` filter and ordered lesson projection. There is no enrollment or lesson-progress implementation to reuse, and no duplicate feature was found.
- The plan documents expected shapes (`course_enrollments`: `course_id,user_id,enrolled_at,completed_at`; `lesson_progress`: `lesson_id,user_id,completed_at`) but explicitly labels these as unverified expectations. The latest user's earlier message reports that `nexora_validate_enrollment_v1` was reviewed and its administrator DELETE handling corrected; this implementation does not alter that function. The message does not provide actual column types/defaults, primary/unique keys, FK target for `user_id`, lesson-progress RLS expressions, or trigger rules.
- No enrollment/progress code was added because using those expected names would violate the current request's no-guessed-columns requirement, and the browser cannot safely determine which user key or conflict behavior to use. The configured Supabase inspection record has no authorized metadata session; prior private table REST 401 responses do not reveal schema or policy expressions.
- Before implementing, the minimum missing evidence is: actual columns/types/nullability/defaults and PK/unique/FKs for both tables (especially whether learner `user_id` is the Auth UUID); exact SELECT/INSERT/UPDATE/DELETE RLS expressions and grants; whether progress is insert-only or upsert/update; course/lesson enrollment gating; and progress/enrollment trigger behavior (including the already-reported DELETE fix). No database permission or live-data mutation is needed to provide this metadata.
- This was a documentation-only blocker update. No feature code, database, RLS, SQL function, administrator, or data changed. No build, lint, acceptance test, or deployment was run for this documentation update. The pre-existing internal application and saved-job code was left untouched.

## Course enrollment and My Learning implementation (2026-10-13)

- Used the user's manual verification without repeating those checks: `course_enrollments` columns `course_id,user_id,enrolled_at,completed_at`, composite primary key `(course_id,user_id)`, `user_id → auth.users(id)`, and existing enrollment/read policies. The user also confirms `lesson_progress` columns `lesson_id,user_id,completed_at`, composite key `(lesson_id,user_id)`, and both FK targets, plus prior review/fix of DELETE handling in `nexora_validate_enrollment_v1`.
- Extended `src/services/courses.js` to get the current user from Supabase Auth, read only their enrollments, check enrollment, and insert an enrollment only after `getPublicCourse()` confirms the course is published. No user ID comes from form input; the verified composite key handles duplicate submissions. Enrollment insert uses the existing RLS/validation trigger and does not attempt DELETE.
- Added an enrollment action and current enrollment state to `CourseDetails.jsx`; added protected `/my-learning` to list the current user's enrollments using existing published course reads. Added bilingual status/loading/error/empty/session-expiry handling and a signed-in navigation link. Existing public course/lesson reading, job applications, and saved jobs are unchanged.
- Lesson-progress read/write and percentage calculation remain disabled. Although its columns and keys were manually confirmed, the exact `lesson_progress` SELECT/INSERT/UPDATE/DELETE RLS rules and trigger behavior (including enrollment/course gating) were not provided. No progress values are fabricated; pages state this limitation.
- No database, RLS, SQL function, administrator, or data changed. Authenticated enrollment, duplicate handling, and My Learning have not been browser-tested. Final acceptance tests and deployment were not run.
- Local checks: `npm.cmd run build` passed (98 modules; Vite emitted the existing >500 kB bundle advisory), `npm.cmd run lint` passed without diagnostics, and `git diff --check` passed with only line-ending notices. These checks do not verify live Supabase permissions or authenticated behavior.

## Company and employer workflow review (2026-10-13)

- Reviewed the existing public company pages/service, public job pages/service, `CompanyDashboard.jsx`, `CompanyJobs.jsx`, `AdminDashboard.jsx`, and route table. Public company browsing is implemented read-only using the previously accepted public company projection and approved/verified filter. Public job browsing is implemented read-only using the published/approved visibility query.
- Company registration, owner profile edits, company job management, and review of company verification requests are not implemented: the dashboard/job-management page files are empty and there are no corresponding write services. `/company-dashboard` remains the generic authenticated unavailable route. `/admin-dashboard` is also only a generic authenticated placeholder; no admin review UI or verified role guard exists.
- No mutation was added because the available verified evidence covers only public company/job reads. The plan's `owner_id`, pending default, and draft job status are expected schema, not confirmed live definitions. The actual owner/Auth FK mapping, company INSERT/UPDATE policy expressions (especially protection against changing owner or `verification_status`), job draft constraints, owner-scoped INSERT/UPDATE policies, and publish/approval enforcement are not documented as verified. Implementing these writes now would guess schema or authorization.
- No schema, RLS, SQL function, admin account, or existing data changed. Internal applications, saved jobs, and course enrollment remain untouched. This review is documentation-only; no acceptance tests, build, lint, or deployment were run.
- Safe implementation requires read-only confirmation of the `companies` ownership/status columns, FK target, required fields/defaults/check constraints, and exact owner/request/admin SELECT/INSERT/UPDATE policies; plus the real job fields/status constraint and company-scoped draft/edit/publish policies. Administrator company-review screens must wait until the existing role mapping and permitted review policy are verified; no new admin capability should be created.

## Company dashboard and draft job management (2026-10-13)

- Implemented the protected `/company-dashboard` route and signed-in navigation link. The dashboard gets the current Auth UID through the Supabase session, lists only that user's companies, shows the actual verification state (`pending`, `approved`, `rejected`), submits a new request with `owner_id` from Auth and `verification_status: pending`, and edits only `name`, `slug`, `description`, `website`, `logo_url`, `country`, and `city`. Blank optional fields are omitted because their nullability is not confirmed. Owner and verification status are never sent in an update payload.
- Added owner-scoped company job listing, draft creation, and draft-only editing. Creation explicitly sets `status: draft`; edits filter by job id, company id, and current draft status, and only send title/description. No publish/unpublish action is present. Both company and job queries also rely on the existing RLS policies; client-side ownership checks are defense-in-depth, not a replacement for RLS.
- Used the user's manual schema/policy facts for company owner/Auth linkage, allowed verification statuses, create/read/update policies and field-protection trigger, job draft/owner policies and protected publication status, and the existence of `nexora_is_admin_v1`. Fields in the management forms are restricted to the same company fields already used by the public projection plus the user-confirmed owner/status fields. Exact required/default constraints and policy expressions were not independently rechecked; database errors remain surfaced to the user.
- Admin review remains unavailable. The function's existence does not establish the browser invocation signature, review queue SELECT permission, or UPDATE permission for changing verification state. No admin UI, new permissions, database/RLS/SQL change, or administrator-account access was performed.
- `npm.cmd run build` passed (100 modules; Vite reported the existing bundle-size advisory), and `npm.cmd run lint` passed without diagnostics after restructuring initial data loading. No browser-authenticated write, owner-isolation, trigger-denial, responsive UI, acceptance, or deployment test was run. Existing application, saved-job, and course-enrollment code was not modified.

## Fail-closed admin dashboard and application review (2026-10-13)

- Implemented the protected `/admin-dashboard` route and replaced the empty admin page. The service obtains the current Auth session and calls the existing `nexora_is_admin_v1`; all dashboard data remains hidden unless the RPC returns the explicit boolean `true`. Missing session redirects to login; false, RPC failure, or unexpected return shape denies access. The function's exact argument/return signature and the current admin role mapping have not been inspected here, so RPC compatibility remains unverified and fails closed.
- Added real exact-count overview queries for approved companies, published jobs at approved companies, published courses, and job applications. Counts are database counts, not fabricated values. Query failures are displayed as unavailable rather than `0`; application count additionally requires the user's reported admin application policy to grant visibility.
- Added a read-only list of the latest 50 job applications using only the user-confirmed `id,job_id,applicant_id,status,applied_at` fields, and a status-only update action restricted in code to the user-confirmed set `submitted,reviewed,shortlisted,accepted,rejected,withdrawn`. The UI does not read cover letters or resume URLs. Existing `nexora_admin_all` and admin branch of `nexora_protect_application_v1` were reported as present/corrected by the user; RLS and the trigger remain the authority and no policy/schema changes were made.
- Company approval queue, job publication review, and course moderation were not implemented. The exact admin SELECT/UPDATE policies and trigger/action semantics for those tables are not confirmed. The existence of an admin helper does not grant those table operations. No Express admin endpoints or role changes were added.
- `npm.cmd run build` passed (102 modules; the existing >500 kB bundle advisory remains) and `npm.cmd run lint` passed without diagnostics. No authenticated administrator/normal-user browser test, live RPC signature check, application status write, or RLS denial test was run; no acceptance suite or deployment was performed.

## Profile and skills identity/error-state hardening (2026-10-13)

- Applied the user's manually verified metadata: `profiles.id` is the primary key and FK to `auth.users.id` with `ON DELETE CASCADE`; `user_skills` has composite PK `(user_id,skill_id)`; accepted proficiency values are `beginner`, `intermediate`, `advanced`, and `expert`; owner policies compare profile/user-skill ownership with `auth.uid()` and an admin policy uses `nexora_is_admin_v1()`. These are user-provided manual findings, not a live connection from this workspace. Exact policy expressions, RLS enabled state, and database grants were not independently inspected in this change.
- Updated `profiles.js` and `skills.js` so each operation obtains the current Auth user internally; profile and skills pages no longer pass a user ID into their data services. RLS remains the database enforcement boundary.
- Updated `Profile.jsx` to distinguish a successful read with no visible row from a failed read. A no-row result shows a create-profile prompt; a read error shows a retry state and does not render an editable form. Profile save is limited to ready/missing states. Registration source review found `Register.jsx` invokes Supabase Auth sign-up only; no profile insert is present in the frontend registration code. Whether an Auth trigger or other backend mechanism creates the row remains unknown.
- Updated `Skills.jsx` to distinguish successful empty results from catalog/user-link read failures, suppress all write controls until both reads succeed, provide a retry action, and support all four database-reported proficiency values.
- `npm.cmd run build` passed (102 modules) and `npm.cmd run lint` passed without diagnostics. Vite continues to warn that the minified bundle exceeds 500 kB. No real account, database connection, write, RLS behavior, or Auth profile-creation mechanism was tested.

## Automatic profile creation after Auth signup (2026-10-13)

- User-reported database inspection confirms `public.nexora_create_profile_after_auth_signup_v1()` and trigger `nexora_create_profile_after_auth_signup_trigger` on `auth.users` after INSERT. The trigger was reported enabled (`enabled_status = O`). The function inserts `NEW.id` into `public.profiles` and uses `ON CONFLICT (id) DO NOTHING`, so the database mechanism is idempotent for an existing profile row.
- This is verified existence/configuration evidence, not a successful runtime test. No signup was performed with a real account, and trigger execution, row creation, confirmation-email behavior, and resulting profile visibility were not tested.
- No frontend, server, database, RLS, Auth settings, or administrator account changes were made for this update. The current `Register.jsx` continues to call Auth signup only; initial profile creation is database-trigger responsibility, while `profiles.js` retains its existing user-initiated upsert on profile save.

## Comprehensive delivery follow-up (2026-10-13)

- Added employer-side application review to the existing Company Jobs panel. The service derives the current user from Supabase Auth, verifies company ownership, scopes applications to that company's job IDs, and writes only `status` using the existing review outcomes `reviewed`, `shortlisted`, `accepted`, and `rejected`. It does not expose resume URLs or applicant profile data. The existing RLS and `nexora_protect_application_v1` remain in force; no policies or schema were changed. Live employer reads/writes and exact allowed transitions still require staging/account verification.
- Added a protected bilingual `/career-assistant` route and an Express provider adapter at `POST /api/ai/assist`. The endpoint requires a Supabase-verified bearer token, validates one of five tasks and up to 6000 characters of user-entered context, applies an 8-per-user/15-minute in-memory limit, enforces HTTPS provider configuration, uses a 20-second timeout, rejects redirects, and does not log prompts. Provider credentials are server-only (`AI_PROVIDER_URL`, `AI_PROVIDER_API_KEY`, `AI_MODEL`). The interface returns an explicit not-configured error instead of fabricated advice. It does not access Nexora private data. Provider configuration, external data handling, generated output quality, and production-scale rate limiting are unverified.
- Replaced blank Projects and Notifications pages with localized readiness notices and protected routing. No data queries or mutations were added because project visibility and notification recipient-only policies are not sufficiently verified. CV upload/storage remains blocked pending verified private Storage policies. These are clearly unimplemented features, not completed CRUD.
- Replaced the template README with local run/build/lint and deployment configuration guidance and added `docs/AI_PROVIDER_SETUP.md`. Updated the audit with a current-state section; older historical entries remain as a record and are explicitly superseded by the latest section.
- Converted route pages to lazy imports with a root Suspense fallback. Build bundle is now split and no chunk exceeds the Vite 500 kB advisory threshold.
- Verification performed: `npm.cmd run build` passed with no chunk-size warning; `npm.cmd run lint` passed without diagnostics; `node --check server.js` passed; `git diff --check` passed (Git emitted only LF-to-CRLF notices). A local Express smoke check returned HTTP 200 for `/api/health` and HTTP 401 for unauthenticated `/api/ai/assist`, using placeholder Supabase configuration and no Supabase request. The repository has no test script or configured unit/integration/browser suite.
- Not tested: authenticated browser journeys, real Supabase/RLS operations, company application review, registration and profile workflows, AI provider calls, mobile/RTL visual behavior, Storage privacy, production CORS/rate limiting, or deployment. No migration, live SQL, database change, administrator change, or deployment was performed.
- Course completion remains derived from lesson progress in the UI. Automatic synchronization of `course_enrollments.completed_at` remains blocked because the exact live `nexora_validate_enrollment_v1()` definition needed for a protection-preserving exception is unavailable; `docs/proposed_course_completion_migration_BLOCKED.sql` is intentionally comment-only.

## Local acceptance-readiness checks (2026-10-13)

- Added a Node built-in test suite and `npm test` script; no test dependency was added. `server.js` now exports `createApp()` and only starts a listener when run directly, so route behavior can be exercised with an injected Supabase Auth stub and provider fetch stub without contacting external services.
- Extracted the company-application service factory into `src/services/applicationService.js`. Production continues to use the configured Supabase client and existing public-job query. Tests confirm Auth UID ownership scoping, application updates limited to the owned company's job IDs and `status` field, rejection of unsupported/withdrawn statuses, and denial for a non-owner. These results do not validate live RLS or triggers.
- Added `src/utils/courseProgress.js` and use it in both Course Details and My Learning. It counts only course lessons with non-null completion timestamps, ignores unrelated progress rows, and returns 0%/incomplete for courses without lessons. Tests confirm both pages call the same helper; this is frontend arithmetic only.
- Automated source checks cover lazy route imports, Suspense fallback, protected application/My Learning routes, English/Arabic copy blocks, and RTL/LTR direction selection. No rendered browser or screen-reader acceptance was run.
- Verification: `npm.cmd test` passed 7/7 tests; `npm.cmd run lint` passed; `npm.cmd run build` passed (109 modules, no >500 kB chunk advisory); `git diff --check` passed with line-ending notices only. Test routes and service behavior used injected stubs; no live Supabase request, authenticated account, database write, or external AI-provider request occurred.
- Still explicitly unverified/unimplemented: Projects data behavior, Notifications data behavior, CV upload and private Storage policies, and live AI provider configuration/calls. Also unverified are authenticated browser flows, live company application permissions/transitions, lesson-progress RLS/triggers, admin role/RPC compatibility, production CORS and distributed rate limiting, and deployment.

## Phase 0 — baseline and open decisions (2026-11-06)

- Reviewed `docs/NEXORA_MASTER_SPEC.md`, this implementation history, `docs/CURRENT_AUDIT.md`, `docs/SUPABASE_READ_ONLY_INSPECTION.md`, `docs/plan.md`, and the current company, job, admin, route, and protected-route source. No live Supabase connection or query was performed.
- Company status evidence is intentionally separated: earlier manual Supabase findings supplied by the project owner say the allowed statuses are `pending`, `approved`, and `rejected`, and ordinary owners cannot change `owner_id` or `verification_status`. Current `src/services/companies.js` still filters public companies with both `approved` and `verified`; `src/services/jobs.js` admits public jobs only when published, linked to an `approved` company, and not expired. `src/services/admin.js` uses the `pending → approved/rejected` review flow. No evidence in the reviewed sources establishes `verified` as a live database status. Resolve the code mismatch using the manually reported status set; do not invent or assume a `verified` status.
- Admin authorization in code is fail-closed: `src/services/admin.js` obtains the current Supabase Auth user, calls `nexora_is_admin_v1()`, and continues only on literal boolean `true`. `ProtectedRoute.jsx` checks authentication only; the admin service performs the additional role gate. The owner previously reported that the helper exists and is executable by `authenticated`, but that fact does not prove table-level read/update permissions.
- Still unverified: current live helper signature/behavior and administrator account-to-role mapping; effective SELECT/UPDATE RLS for company review and job publication; and actual live execution of the dashboard operations. No administrator account was inspected or changed. These checks require authorized read-only inspection and later staging tests with the appropriate roles.
- Other open requirements before their respective phases: Google metadata synchronization and deliberate avatar deletion behavior; instructor/course-authoring permissions; community and analytics scope/data definitions; private-project and notification recipient policies/event source; private CV Storage policies; and a least-privilege design plus staging validation for automatic course completion. The reference image's sample content/statistics must not be treated as Nexora data.
- Documentation-only update: `NEXORA_MASTER_SPEC.md` now records the status discrepancy, provenance, admin authorization boundary, unverified live permissions, and open decisions. No frontend, backend, database, Auth, RLS, trigger, function, or administrator changes were made. Tests, lint, and build were not run because this phase changed documentation only.

## Phase 1 — homepage redesign (2026-11-06)

- Replaced the homepage embedded in `App.jsx` with a dedicated `HomePage.jsx`; all other route components, backend files, Supabase services, authentication, and database permissions were left unchanged. The shared `Navbar` remains in use.
- Added a responsive, bilingual homepage with scoped styles, RTL/LTR-aware layout, existing theme tokens, a two-field search that opens `/jobs` with keyword/location query parameters, and working links to existing jobs, learning, and companies routes. The existing API health check remains available in a compact expandable section.
- The recent jobs section uses `listPublicJobs()` and therefore retains the existing published + approved-company + not-expired filters. The learning section uses `listPublicCourses()`, which returns published courses only. Both sections show loading, empty, and error states and render links to the corresponding existing detail routes. No sample listings, course data, or statistics were added.
- Reused the existing `CompanyLogo` component for real company logos with its fallback. The hero photo remains an external Unsplash source with a CSS visual fallback if it fails; image loading and the visual design were not browser-tested. Course cards use actual course fields and abstract CSS cover treatment because the current course query/schema has no image field.
- Checks: `npm.cmd run lint` passed; `npm.cmd test` passed 9/9 existing tests; `npm.cmd run build` passed (113 modules, no bundle-size advisory); `git diff --check` passed with Git line-ending notices. These checks do not establish live Supabase data/permissions or rendered browser acceptance.
- Remaining unverified: authenticated/live Supabase responses for homepage jobs and courses, external hero image availability, actual visual rendering across mobile sizes, both languages, and both themes. No deployment or database/backend/auth changes were made.

### Phase 1 — shared navigation and design-system foundation (2026-11-06)

- Aligned the shared `Navbar` with the reference's compact desktop header and added an icon-and-label bottom navigation at mobile widths, using only existing public routes. Preserved language/theme controls, Auth account menu, and Supabase sign-out behavior.
- Updated shared navigation/card sizing, logical RTL active indicators, keyboard focus and disabled-button states, listing width, and mobile safe-area spacing. These styles support existing pages without changing page data or route behavior.
- Verification after this group: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed (113 modules, no bundle-size advisory); `git diff --check` passed with Git line-ending notices. No browser visual or real Auth/Supabase acceptance was run.

### Phase 1 — public jobs, companies, and learning pages (2026-11-06)

- Reworked `/jobs` to use a reference-like page heading, compact search panel, real existing employment/workplace filters in a sidebar, results list, and selected-job preview. The search URL parameters, result selection, detail links, save controls, and existing published/approved/unexpired query remain in place. No filter field or dataset was added.
- Tuned shared company/course cards, details layouts, and lesson presentation to the reference's compact blue-and-white cards. Real company logos continue through `CompanyLogo`; course pages use existing course/lesson fields and do not fabricate course artwork or metadata.
- Verification after this group: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed (113 modules, no bundle-size advisory); `git diff --check` passed with Git line-ending notices. No real Supabase request or browser screenshot was run.

### Phase 1 — job-seeker account workspace (2026-11-06)

- Added a reusable dark workspace navigation shell for `/profile`, `/skills`, `/applications`, `/saved-jobs`, and `/my-learning`, with active route indication and existing working links including Career Assistant. At medium widths it becomes horizontally scrollable; mobile also retains the shared bottom navigation.
- Reused existing page forms/cards and did not change profile, skills, application, saved-job, or enrollment services or their data flows. Login/registration/reset remain separate Auth pages and are scheduled for the next group.
- Verification after this group: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed without diagnostics after removing now-unused direction variables; `npm.cmd run build` passed (114 modules, no bundle-size advisory); `git diff --check` passed with Git line-ending notices. No authenticated user session or real Supabase operation was tested.

### Phase 1 — employer and administration workspaces (2026-11-06)

- Added a shared management workspace sidebar for the existing company and admin dashboards. Links point to existing company sections or admin review sections; the dashboards keep their current forms, real query results, loading/errors, and actions.
- Kept the admin service's explicit `nexora_is_admin_v1()` gate and all underlying RLS expectations untouched. No changes were made to company ownership, publication, approval, administrator role, or database flows.
- Verification after this group: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed cleanly after removing an unused direction variable; `npm.cmd run build` passed (115 modules, no bundle-size advisory); `git diff --check` passed with Git line-ending notices. Admin/company operations remain unverified against live Supabase and real accounts.

### Phase 1 — authentication, assistant, and unavailable sections (2026-11-06)

- Refined login, registration, and password-reset branding and shared form surfaces without changing Supabase Auth calls, OAuth callbacks, or validation. The existing Google control and email/password forms remain intact.
- Tuned Career Assistant layout while retaining its current Express request, privacy notice, and result/error behavior. Projects and Notifications still state that their data features are unavailable; they now share the user workspace navigation without querying or mutating those tables.
- Final group checks: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed without diagnostics; `npm.cmd run build` passed (115 modules, no bundle-size advisory); `git diff --check` passed with Git line-ending notices. No rendered browser comparison, real Supabase session, provider request, or admin/company acceptance test was performed.

### Phase 1 — public-page visual refinement (2026-11-06)

- Extended the shared design tokens with responsive page gutters, card/control radii, and theme-aware card shadows. Refined public listing/detail card and image fallback surfaces to use the light/dark theme tokens.
- Added bilingual client-side company search over the already-loaded company name, description, city, and country, with an explicit no-match state and clear action. No database query or schema field was added.
- Added abstract course cover artwork based only on each real course title's initial. The live course schema used by the service has no course-image field, so no fabricated course image or metadata was introduced. Course language and recognized proficiency labels now display in the selected UI language.
- Reused the same visual treatment on Home, public Jobs and Job Details, Companies and Company Details, Learning, and Learning Details without changing their Supabase services, routes, authentication, or backend behavior.
- Verification after this refinement: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed (115 modules, no bundle-size advisory); `git diff --check` passed with Git line-ending notices. These checks do not verify live Supabase behavior.
- Browser inspection was attempted against the local Vite app with installed headless browsers, but the environment's GPU process failed before producing a screenshot. Therefore no visual browser acceptance is claimed; Arabic/English, RTL/LTR, light/dark, and mobile appearance still need visual review in a working browser.

### Phase 2 — user workspace UI (2026-11-06)

- Refined the shared authenticated-user sidebar to match the reference workspace navigation, including existing Projects and Notifications routes. Those destinations remain explicit unavailable-feature notices; no feature is presented as implemented. No standalone user dashboard route exists, so no route or dashboard data view was added.
- Polished profile form/avatar surfaces, skill form/list cards, application cards and status badges, and saved-job cards. Removed an internal numeric job ID from the application card heading and replaced the unavailable-skill ID fallback with a clear localized label.
- Added visual progress bars and course-title initials to `/my-learning`, using the existing enrollment and lesson-progress data and the shared `calculateCourseProgress` result. Corrected the Arabic enrolled label. No enrollment status, service, or database behavior was changed.
- Preserved routes, Supabase service calls, Auth/session handling, ownership and actions. No database, RLS, authentication, backend, or admin-permission changes were made.
- Verification: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed (115 modules, no bundle-size advisory); `git diff --check` passed with Git line-ending notices. No live Supabase calls or authenticated acceptance were tested.
- Browser visual inspection: the local app rendered in headless Chrome, but direct `/profile` navigation correctly redirected to `/login` because no authenticated browser session was available. The protected user pages therefore could not be visually inspected in-browser. RTL/LTR, both themes, and mobile layouts remain pending visual verification with an authenticated session/browser.

### Phase 3 — company workspace and admin dashboard UI (2026-11-06)

- Refined the existing company workspace shell, page heading, company request/edit form, company cards, verification badges, and job-management sections. Company logos and company/job counts are sourced from existing records and in-memory service results only.
- Reworked company job rows into responsive cards so draft actions and each job's existing application-review section fit the layout without changing review workflows. Existing owner-scoped services, draft-only editing, and review statuses remain unchanged.
- Refined the admin dashboard's shared management shell, real overview cards, application-review layout, and company/job review cards. Pending company cards now show existing logo, location, description, and localized status fields already returned by the admin service; draft cards show the existing description. Approve/reject/publish actions and the keep-as-draft behavior remain unchanged.
- Kept the admin service's `nexora_is_admin_v1()` gate and all existing authorization checks. No service, route, database, RLS, authentication, backend, company-approval, publication, or administrator access behavior was changed.
- Verification: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed (115 modules, no bundle-size advisory); `git diff --check` passed with Git line-ending notices. These checks do not verify live administrator/company permissions or Supabase operations.
- Browser visual inspection was attempted with headless Chrome. The protected `/company-dashboard` route redirected to `/login` because no authenticated session was available; therefore the company and admin workspace pages could not be visually inspected with real data. Mobile, RTL/LTR, both themes, and authenticated management states remain unverified in-browser.

### Phase 4 — authentication, career assistant, and remaining pages UI (2026-11-06)

- Refined the existing Login, Registration, and Password Reset screens with short localized context copy and shared theme-aware auth typography. Existing email/password, Google OAuth, password recovery, callback, and session behavior is unchanged.
- Improved Career Assistant form clarity with an accessible live character count for its existing 6,000-character limit. The existing protected route, Express endpoint request, privacy notice, loading/error handling, and real provider response remain unchanged.
- Made Projects and Notifications' unavailable state more explicit with a localized status label. These pages still perform no project/notification reads or writes; no feature was represented as functional without verified policies.
- Added the shared Navbar and localized explanatory copy to the existing not-found route. Existing route matching and destination behavior are unchanged.
- No backend, Express, API, Supabase service, Auth flow, database, RLS, permission, or administrator behavior was changed.
- Verification: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed (115 modules; no chunk-size advisory); `git diff --check` passed with line-ending notices only. Tests use local stubs/source checks and do not establish live Auth, Supabase, or AI-provider behavior.
- Browser inspection was attempted at a 430px viewport. Headless Chrome displayed the global “Loading Nexora…” Suspense fallback instead of the route, so rendered visual acceptance could not be completed. No authenticated user journey, Arabic/English rendered comparison, RTL/LTR, dark/light, or mobile acceptance is claimed. Live auth/provider behavior remains unverified.

### Phase 5 — frontend visual review and consistency pass (2026-11-06)

- Reviewed the reference image, the route table in `App.jsx`, shared navigation/workspace components, global tokens/styles, and all existing page components from Phases 1–4. No data/services, routes, backend, Auth, RLS, permission, or admin behavior was changed.
- Fixed the Google sign-in mark: the external image source rendered as a broken image in local Chrome, so the control now uses an embedded four-color Google G SVG and no longer depends on that image request. OAuth click behavior, labels, loading, and disabled states are unchanged.
- Fixed light-only company/job status badge colors in dark theme by moving warning/success/danger badge surfaces, borders, and text to shared theme tokens. Kept the existing semantic color families and state names.
- Converted remaining asymmetric-page inset declarations for the homepage hero caption and course-card accent to logical inline properties so they follow RTL/LTR.
- Browser review used local headless Chrome/CDP. Desktop screenshots were reviewed for Home, Login, Registration, Password Reset, Jobs, Companies, Learning, and Not Found. At a 390px emulated mobile viewport, Arabic + dark theme were reviewed for Home, Jobs, Registration, Password Reset, and Not Found; Home/Jobs/Companies/Learning/Registration/Reset/Not Found all reported `scrollWidth == clientWidth` (390px), with RTL and dark theme active. The visual review confirmed the local Google mark and the responsive login form.
- Public listing screenshots showed loading states during inspection; the Home jobs area later showed its existing error state. No live Supabase-backed records were available/verified, so listing/card states with real rows and detail-page data were not accepted as visually verified. Protected Profile, Skills, Applications, Saved Jobs, My Learning, Career Assistant, Projects, Notifications, Company Dashboard, and Admin Dashboard redirected to Login without an authenticated session and could not be visually reviewed. Their source/CSS was reviewed, but authenticated rendering, live data, and protected workflows remain unverified.
- Updated the existing Google branding source test to assert the local SVG mark and all four official colors instead of requiring the previous remote PNG URL. Its first run correctly identified that stale assertion after the image-source change.
- Final automated checks: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed (115 modules, no chunk-size advisory); `git diff --check` passed with Git LF-to-CRLF notices only. No live Auth, Supabase, AI-provider, or administrator operation was tested.

### Premium visual upgrade — public discovery and shared workspaces (2026-11-06)

- Replaced remote Unsplash art on Home, Jobs, Companies, and Learning with four locally bundled editorial images: a career workspace hero, job-search portfolio, office campus, and study desk. These are illustrative section imagery only; no generated image is presented as a real company, person, job, or course. Real company logos and live data paths remain unchanged.
- Strengthened the home hero composition with a local image, layered lighting, glass navigation links to existing Jobs/Learning/Companies routes, deeper surfaces, and restrained hover motion. Improved public listing headers with purpose-matched imagery; enhanced job, company, course, detail, and course-art surfaces with richer depth and consistent blue-based accents.
- Applied shared visual treatments to user and management workspace shells, profile/forms, applications/saved-job/skill cards, admin metrics and review cards, Career Assistant, feature-unavailable notices, authentication, and not-found states. Added responsive image placement and reduced-motion-aware interactions. Existing routes, real Supabase/API calls, Auth flow, loading/error/empty behavior, and authorization were preserved; no backend or database files were changed for this upgrade.
- Browser inspection with local headless Chrome reviewed Home (desktop English/light and mobile Arabic/dark), Jobs (mobile Arabic/dark), Companies (desktop English/light), Learning (mobile Arabic/dark), and Login (mobile Arabic/dark). Local editorial images loaded successfully. Measured page widths matched 390px on the inspected mobile routes. The Profile route redirected to Login without a real authenticated session; protected user, company, and admin pages therefore remain unverified in a signed-in browser. Listing requests remained in their existing loading state during this inspection, so real-data card layouts and live Supabase responses were not verified.
- Verification: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed (119 modules, bundled local imagery, no chunk-size advisory); `git diff --check` passed with line-ending conversion notices only. These local checks do not establish live Supabase, Auth, admin, or provider behavior.

### Homepage prototype — Futuristic Career Universe (2026-11-06)

- Inspected the project reference image `src/assets/Nexora Career Platform UI Showcase.png` and used it as a primary composition reference: compact career-platform navigation, prominent hero/search, opportunity cards, and a clearly grouped learning experience. This is a homepage-only prototype; no other page components or styles were changed in this step.
- Layered a custom transparent orbital-compass illustration over the existing local career workspace photograph, with restrained blue/cyan/violet glow and motion. The cutout was converted to WebP for the homepage at about 267 kB. Added a bilingual AI Career Assistant CTA with an existing `/career-assistant` route and a context-sharing privacy cue; no assistant behavior was mocked.
- Kept the recent jobs and published courses tied to the existing Supabase services and retained their loading/error/empty states. The three career-journey links point to existing Jobs, Learning, and Companies routes, with no invented user progress or statistics. Footer links use existing routes.
- Browser inspection reviewed a 1440px English/light full-page homepage and a 390px Arabic/RTL/dark full-page homepage. All hero images loaded; the inspected widths matched their viewport widths. Real job/course cards were not available during capture, so their loading-state presentation was reviewed instead. No authenticated assistant submission or provider response was tested.
- Saved compressed review captures at `docs/previews/nexora-home-prototype-desktop.jpg` and `docs/previews/nexora-home-prototype-mobile-ar-dark.jpg`.
- Verification: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed with the optimized WebP illustration and no chunk-size advisory; `git diff --check` passed with Git line-ending conversion notices only. No backend, Supabase, Auth, database, RLS, permissions, or other page files were changed for this homepage-only prototype.

### Professional Profile visual prototype (2026-11-06)

- Rebuilt only the authenticated `/profile` page presentation around the existing `profiles` fields: `display_name`, `avatar_url`, `bio`, `city`, `country`, and `preferred_language`. The profile form still uses `getOwnProfile()`/`saveOwnProfile()` and retains its loading, error, retry, missing-row, save, and success behavior.
- Added a privacy-aware identity banner using the existing local career photograph and orbital illustration, an avatar preview using only the user's supplied URL or an initial fallback, a completion bar calculated from five profile content fields (name, photo, overview, city, country), and a professional-overview card. No email, phone, public-share, or download-CV action is added.
- Added a skills panel using existing `getSkillOptions()` and `getOwnSkills()` services. It displays only the current user's actual skills and stored proficiency, with independent loading/error/empty states and a link to existing skill management. No skill, project, course-progress, or employment data is fabricated.
- Current `profiles` code/schema knowledge does not provide a headline/current role, work availability, experience, education, CV upload/download, or public profile route. The `Projects` route is currently unavailable. Those sections/actions are omitted or explicitly marked unavailable rather than represented as working. The page privacy note clarifies that email/phone do not appear in this view; it does not claim a public visibility policy.
- Browser inspection attempted at 390px; `/profile` redirected to `/login` because no authenticated browser session was available. Therefore the protected profile rendering, live profile/skills data, and actual save permissions were not visually or operationally tested. No fake account/session was created.
- Verification: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed; `git diff --check` passed with line-ending conversion notices. No Supabase schema, RLS, Auth, backend, or permissions changes were made.

### Homepage redesign — premium career studio (2026-11-06)

- Redesigned only `src/pages/HomePage.jsx` and `src/pages/home-page.css`. Replaced the previous split pale hero and repeated orbit illustration with a single dark editorial career-studio composition, an integrated real job search form, a compact three-step route strip, a dense real-data job area, a distinct image-led learning panel, and a bespoke CSS career-assistant motif.
- Added `src/assets/nexora-career-studio.webp`, a locally bundled, purpose-made abstract workspace image with no people, company marks, text, or fabricated product data (about 168 kB). Kept the existing local learning editorial photo. Images use cover crops within their intended hero/panel compositions and do not link externally.
- Public jobs and courses remain loaded through their existing `listPublicJobs()` and `listPublicCourses()` services; job-search parameters and all existing destinations remain unchanged. Loading, empty, and error states are visually distinct. Error states now offer a retry that repeats the same existing read service. Career Assistant and platform-health actions remain connected to their existing routes/API.
- Kept the homepage localized in Arabic/English and logical-direction CSS. Added responsive hero/search, career-step, listings, learning panel, assistant and footer layouts, plus reduced-motion handling. No other page, service, route, Auth, backend, Supabase schema, RLS, permission, or administrator behavior was changed.
- Browser review used local headless Chrome. Reviewed a 1440px English/light desktop capture and a 390px Arabic/RTL/dark mobile capture. The page had no horizontal overflow at mobile width (390px document width); the rendered local hero and learning images both loaded. Review captures: `docs/previews/nexora-home-redesign-desktop.png` and `docs/previews/nexora-home-redesign-mobile-ar-dark.png`.
- The real job/course requests remained in their loading states during capture. No live Supabase rows, listing error/retry response, authenticated workflow, or backend health response was verified in this browser pass. This does not establish live API or database availability.
- Final checks: `npm.cmd test` passed 9/9; `npm.cmd run lint` passed; `npm.cmd run build` passed; `git diff --check` is recorded after the final documentation update. No deployment was performed.

### Functional verification pass — routes and available tests (2026-11-06)

- Ran `npm.cmd test`: 9/9 passed. Existing automated cases cover Express health/identity auth boundaries, Career Assistant request validation and unconfigured-provider handling (with mocked integrations), company-application review ownership/status rules (mocked data layer), course-progress arithmetic, route/language lazy-loading wiring, and Google OAuth UI wiring. These tests do not authenticate to live Supabase or call a configured AI provider.
- Ran lint and production build successfully. `git diff --check` reported only the workspace's existing LF-to-CRLF conversion notices, not whitespace errors.
- Browser route sweep in local headless Chrome opened `/`, `/jobs`, `/companies`, `/learning`, `/login`, `/register`, `/reset-password`, all protected user/company/admin/assistant/projects/notifications paths, and a not-found route. No runtime JavaScript exceptions occurred. Unauthenticated visits to `/profile`, `/skills`, `/applications`, `/saved-jobs`, `/my-learning`, `/company-dashboard`, `/admin-dashboard`, `/career-assistant`, `/projects`, and `/notifications` redirected to `/login` with the requested return path. This verifies guest gating only; it does not verify role authorization for authenticated non-admin/company users.
- Exercised the homepage search form in-browser with a role and location query; it navigated to `/jobs?keyword=Data+analyst&location=Beirut`. Language and theme controls changed the document to Arabic/RTL and dark mode. At the 390px mobile viewport `scrollWidth` matched the viewport; desktop `scrollWidth` matched the 1425px document viewport. Homepage images loaded. Public listing requests returned no visible rows and remained in loading during the capture, so no Supabase-backed listing/detail data was verified.
- A longer browser network check observed failed `GET` and CORS `OPTIONS` requests to the Supabase REST paths for `jobs` and `courses`, ending as `net::ERR_NETWORK_ACCESS_DENIED` in this environment. Once those requests failed, the UI correctly displayed its explicit localized error state and retry control. This is an environment network-access failure, not evidence of invalid credentials, schema, or RLS; no successful live Supabase response was obtained.
- Reviewed the registration, login, recovery, saved-job, application, course-enrollment/progress, company dashboard, admin service, and Career Assistant code paths in addition to the automated cases. No verified defect suitable for a safe code-only fix was found in this pass.
- Still requires a normal authenticated account and working Supabase/Auth settings: email registration/confirmation, email and Google login, persisted/expired session, logout, profile/skills reads and writes, saved-job insert/remove, application insert/duplicate/withdrawal, enrollment and lesson progress writes, and company-owner operations. Admin dashboard data/actions require an authorized admin account; unauthorized authenticated-role behavior also needs a controlled role test. Password reset email delivery and completion need a valid recovery link. Notifications and Projects remain explicitly unavailable in the product because safe schemas/policies are not verified. Career Assistant provider response/rate-limit behavior remains unverified without server configuration. Populated job/company/course detail pages and filters need actual visible records. No live account, database record, production data, or secret was used or modified.

### Full functional audit and professional skill-catalog improvements (2026-11-06)

- Re-ran the full existing local suite after adding pure skill-catalog helper tests: `npm.cmd test` passed 10/10. `npm.cmd run lint` and `npm.cmd run build` passed. Browser checks from this audit verified direct route loading, guest redirects for protected paths, home job-search URL parameters, language and theme toggles, and no runtime exceptions. No real Auth or authenticated workflow was exercised.
- Added a bilingual searchable skill catalog to `/skills`, searching the existing `skills.name` and `skills.category` values and grouping matching options by the existing category. The user still adds only catalog records, chooses one of the four confirmed proficiency values, changes proficiency, and removes own skills through the existing service. `/profile` now also shows the catalog category alongside each actual user skill. No custom skill, evidence value, profile field, or Supabase query was invented.
- Added `src/utils/skillCatalog.js` and automated tests for filtering/grouping behavior. These tests use isolated unit-test fixtures only; no fixture was seeded to the product or database.
- Confirmed evidence fields are not part of the documented/current `user_skills` projection (`user_id,skill_id,proficiency`) or the known skill catalog projection (`id,name,category`). Skill evidence UI is therefore not implemented. A schema proposal for approval, if evidence is desired: either nullable `evidence_type`, `evidence_url`, and `evidence_description` columns on `user_skills` for one evidence item per skill, or a separate `user_skill_evidence` table keyed by `(user_id, skill_id, evidence_id)` for multiple items. The latter needs an FK to the existing composite skill ownership key, owner-only CRUD RLS using `auth.uid() = user_id`, URL/length constraints, and an explicit decision about whether evidence is private or visible on any future public profile. No migration or policy change was applied.
- No user-to-user chat table, service, route, or Realtime subscription exists in the repository; the word “messages” currently refers only to the AI provider request format. Chat is blocked pending schema and policy approval. Proposed private direct-message model: (1) `chat_directory(user_id PK/FK auth.users, display_name, avatar_url, discoverable, updated_at)` with opt-in, non-sensitive directory fields and owner-only writes; (2) `conversations(id, member_low_id, member_high_id, created_at, updated_at)` with Auth FKs, canonical-order check, and a unique pair; (3) `conversation_messages(id, conversation_id, sender_id, body, created_at)` with non-empty/length constraints and a `(conversation_id,created_at,id)` index; (4) `conversation_read_state(conversation_id,user_id,last_read_at)` with a composite PK and membership FKs/validation. Proposed RLS: conversations/messages are selectable only by either member; message inserts require `sender_id = auth.uid()` and membership; prohibit message update/delete; read-state is limited to the row owner and conversation member. Conversation creation should use one narrowly scoped `SECURITY DEFINER` RPC using `auth.uid()`, empty `search_path`, qualified names, validation of opt-in recipient, idempotent canonical pair creation, and EXECUTE granted only to `authenticated`; do not rely on `current_user` or a client GUC. Realtime would subscribe only to RLS-protected messages and requires separate verification of publication and Realtime authorization. Rate limits/block/report behavior and conversation discovery need product approval before implementation.
- The latest owner-supplied Supabase metadata says the Data API schemas are `public` and `graphql_public`, with 0 of 17 tables and 0 of 13 functions exposed at the time reported. Do not assume the proposed chat objects would be usable by the browser; the intended API exposure or an authenticated backend path must be reviewed explicitly. Current workspace browser requests to `jobs`/`courses` fail with `net::ERR_NETWORK_ACCESS_DENIED`, so no live schema, RLS, API exposure, storage, or realtime behavior was tested in this pass.
- No verified functional defect was fixed. Searchable skills were an explicitly requested capability gap and were added using the known schema. Chat and skill evidence await review/approval for schema, privacy, API exposure, and policies. Registration/login/logout/reset, authenticated profile/skills, job application/save, enrollment/progress, company-owner, administrator, notification, and live AI-provider workflows remain unverified for the reasons documented above.


### Phase 9 continuation — malformed route handling and Profile route wiring (2026-12-23)

- Compared the current source with `docs/plan.md` v1.0 and `docs/NEXORA_MASTER_SPEC.md`. Current work remains in Phase 9 integration/UX, with unfinished or unverified requirements from Phases 2–8 and Phase 10 still outstanding. Projects, Notifications, private CV storage, rule-based matching, instructor ownership, live Supabase/RLS, and authenticated role workflows remain blocked or incomplete as described above.
- Fixed confirmed malformed percent-encoding crashes for job, company, and course detail paths. Invalid encoded route segments now fall through to the existing not-found page; valid route parameters retain their existing behavior. No routes, APIs, database structures, or authorization contracts changed.
- Extended automated coverage for valid/malformed route decoding and for Profile lazy-route, protected-route, default-export, and workspace-link wiring. This verifies source wiring only; a signed-in Profile page and its live profile/skill reads remain unverified because no authenticated browser session was available.
- Verification after the code change: `npm.cmd test` passed 11/11; `npm.cmd run lint` passed; `npm.cmd run build` passed (122 modules; no chunk-size advisory). No live Supabase request, account, database, or provider was used or changed.

### Phase 3 continuation — public job pagination and test documentation (2026-12-23)

- Added client-side pagination to `/jobs` over the existing filtered, published, approved-company result set (10 results per page). Keyword/location/employment/workplace changes return to page one; the selected-job preview follows the newly selected page. No API/query contract, database object, fixture data, or result visibility rule changed.
- Added regression coverage for page slices, invalid page sizes, out-of-range pages, and Profile route/link wiring. The Profile assertions verify only source wiring, not an authenticated Supabase read or save.
- Corrected the README test instructions to reflect the existing `npm test` script and its mocked integration limits.
- Verification after this group: `npm.cmd test` passed 12/12; `npm.cmd run lint` passed; `npm.cmd run build` passed (123 modules; no chunk-size advisory). No live Supabase or authenticated browser test was possible in this pass.
- The reported signed-in Profile failure is not diagnosed. `/profile` is registered, lazy-loaded, linked, and protected; without a valid browser session and database response, its authenticated load/save path cannot be marked verified. Continue at Phase 2.3 with a reproducible signed-in browser failure or authorized staging account, while preserving the existing data and policies.

### Phase 1 / Phase 2 integration check — Supabase connectivity blocker (2026-12-23)

- Started the existing Express server with its configured environment without printing environment values. `GET /api/health` returned `success: true`.
- The existing read-only `GET /api/supabase-test` returned HTTP 500 with its intentionally generic query-failure response. A separate REST request with `select=id&limit=0` (no application rows) failed before receiving an HTTP response (`TypeError`). No response body, URL, key, or data was printed.
- This verifies that the current environment cannot complete a Supabase read. It does not distinguish local network denial from Data API exposure, schema-cache, or permission configuration. No RLS, grants, schema, API exposure, or production data was changed.
- Consequence: the signed-in Profile load/save, role-specific database authorization, and other Supabase-backed paths cannot be marked verified here. Resume with an authorized staging session or a working approved read-only Supabase connection; inspect current policies and exposure before proposing any change.

### Phase 9 continuation — Supabase network and anonymous metadata verification (2026-12-23)

- Repeated the same configured connectivity checks with outbound network access available. The zero-row REST request to the existing `skills` table returned HTTP 200, and the existing Express `/api/supabase-test` returned HTTP 200. The earlier HTTP 500 and pre-response `TypeError` were caused by this workspace's restricted outbound network, not by a confirmed invalid project URL/key or server query bug. No secret values were logged.
- Safe zero-row requests using the public anon key returned HTTP 200 for `skills`, `companies`, `jobs`, and `courses`; requests returned HTTP 401 / SQLSTATE `42501` for `profiles`, `user_skills`, `saved_jobs`, `job_applications`, `course_enrollments`, `lesson_progress`, `user_projects`, and `notifications`. These results describe the anon role only. They do not establish authenticated grants, RLS behavior, or that the private-table denials are defects.
- No code, API contract, schema, grant, policy, or database data was changed for this check. The actual authenticated profile and skill query paths remain unverified. Next required evidence is the current Dashboard SQL metadata for table RLS flags, anon/authenticated table grants, and policies, followed by testing with a controlled signed-in account.

### Phase 9 continuation — query-to-schema review (2026-12-23)

- Reviewed the read-only inspection procedure in `docs/SUPABASE_READ_ONLY_INSPECTION.md` and the live query sites in the frontend. The workspace has no connected Supabase Dashboard, SQL catalog connection, or Supabase MCP session, and no Dashboard metadata result was supplied; therefore live columns, grants, RLS flags, policies, and API exposure remain unverified.
- Confirmed the source-level access pattern: `profiles` is read by authenticated user ID and upserted with that same ID; `user_skills` is read/inserted/updated/deleted with the authenticated user ID; `skills` is queried as a catalog. Public listing code reads `jobs` joined to approved companies and `courses` filtered to published status. These are query expectations, not proof of policy or exposure intent.
- The admin client checks `nexora_is_admin_v1()` before its admin queries, while company client workflows check ownership in some calls. These client checks do not replace RLS. Current anonymous zero-row probes do not test any authenticated user or role.
- No confirmed application-code defect was established from available evidence, so no source behavior or database security setting was changed. Next step is to run the metadata-only queries in `docs/SUPABASE_READ_ONLY_INSPECTION.md` through the project Dashboard and inspect Integrations → Data API → Settings, then use the app with separate authorized test accounts for student, company owner, and administrator. Do not use a service-role key for browser testing.

### Auth account type and post-login routing review (2026-12-23)

- Confirmed `AuthContext` retains the Supabase session and `session.user`, but has no resolved account type or role-loading/error state. Password login and Google OAuth return to the safe `returnTo` path, defaulting to `/`; neither selects a role-specific destination.
- Confirmed the existing admin service calls `nexora_is_admin_v1()` and requires literal `true`; company services derive owner identity from `supabase.auth.getUser()` and filter `companies.owner_id` by that Auth UUID. There is no frontend role lookup of `public.users`, `public.user_roles`, or `public.roles`.
- The plan documents both a `public.users.role` field and the normalized `roles`/`user_roles` tables, but the current live columns, foreign-key path, grants, RLS, role values, and consistency between those sources have not been inspected. The admin RPC signature/mapping is also not currently available in this workspace. Treating either role field, profile metadata, or company ownership alone as the complete account source would risk silently misclassifying multi-role or restricted accounts.
- No account resolver or dashboard redirect was added pending read-only confirmation of the live mapping. This is an explicit blocker, not a completed fix. Required evidence: inspect the columns and FK constraints for `users`, `user_roles`, and `roles`; inspect grants/RLS policies and the `nexora_is_admin_v1` signature; then privately verify role mappings for separate staging accounts. Never alter role assignments or use a service-role key for client tests.
- Existing owner-supplied metadata recorded in `docs/CURRENT_AUDIT.md` does confirm `profiles.id → auth.users.id`, an idempotent Auth signup profile trigger, and `companies.owner_id → auth.users.id`; this supports the current own-profile and company-owner query identity shapes. It does not confirm the `users`/`roles`/`user_roles` mapping or whether an owner is an active/approved company account. Those unresolved facts still block a complete account resolver and role-specific redirects.

### Auth account resolution and post-login routing implementation (2026-12-23)

- Added `src/services/accountResolution.js` using the owner-supplied verified mapping: obtain the current Auth UUID from `auth.getUser()`, select `public.users` by `auth_id`, use that row's bigint `id` for `user_roles.user_id`, then resolve `roles.name` by assigned bigint role IDs. It loads only the caller's profile and company records filtered by the Auth UUID. No user ID is accepted from the UI.
- The resolver compares the legacy `users.role` admin claim with normalized `roles.name = admin` and requires the existing `nexora_is_admin_v1()` to return strict boolean `true` before returning Admin. Missing rows, inaccessible role/company/profile queries, unresolved assigned role IDs, conflicting admin claims, unsupported role names, and RPC failure produce explicit fail-closed account-resolution errors. Company ownership is independent and the original company `verification_status` values are retained; the resolver does not infer approval.
- AuthContext now resolves on session restoration and auth-session changes, deduplicates an in-flight lookup per session token, ignores stale async results, exposes resolution loading/errors and refresh, and clears account state on logout. An expired/invalid session clears stale context and returns protected routes to login. Password login waits for resolution. Google OAuth callback waits for the same resolved context. Safe `returnTo` destinations are retained; default destinations are `/admin-dashboard`, `/company-dashboard`, or `/profile` for resolved admin, company, or personal accounts. A non-admin cannot use a `returnTo` targeting the admin dashboard.
- The Profile page reuses the resolved own-profile row when available and falls back to its existing `getOwnProfile()` query if role resolution fails, preserving the existing page and RLS-scoped save behavior. The admin route also waits for a resolved Admin account before rendering; `src/services/admin.js` keeps its existing RPC authorization check.
- Existing project notes document `user` and `admin` roles; the resolver also recognizes an explicitly returned `student` role and a company account only with an owned company record. Other normalized roles fail closed as unsupported rather than being silently mapped. Current role names could not be read with the anon key: `roles?select=name` returned HTTP 401 / `42501`. No authenticated session was available to verify actual role names, role-table RLS, or live account mappings.
- Added `tests/account-resolution.test.js` for role classification, verified admin gate, conflict/missing/unsupported errors, company verification status retention, safe redirects, bigint join scoping, auth failure, and role lookup failure. These use isolated test doubles and are not live account tests.
- Verification: `npm.cmd test` passed 19/19; `npm.cmd run lint` passed without diagnostics; `npm.cmd run build` passed (124 modules); `git diff --check` passed with existing LF/CRLF notices. Student, job-seeker, company, and admin staging logins; OAuth against live Auth; refresh/logout journeys; profile persistence; and cross-account RLS isolation remain unverified pending staging sessions and authenticated role-table visibility.
