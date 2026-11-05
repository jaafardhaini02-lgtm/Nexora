# Supabase schema and permission inspection (read-only)

Updated: 2026-10-13

## Access result

No Supabase project session, SQL/catalog connection, or Supabase MCP resource is connected in this workspace. Plugin discovery found the Supabase integration, but it is `installed: false`; its advertised capabilities include schema changes and SQL execution, so it was not connected or invoked. The `.env` file was not opened. Previous anonymous REST probes do not grant catalog access: private relation reads returned HTTP 401 and do not distinguish missing grants from RLS.

The exact live schema, FK targets, constraints, indexes, policy definitions, triggers, and administrator role linkage therefore remain **unknown** except for the narrow public query fields recorded in `CURRENT_AUDIT.md` and prior implementation-status entries. The plan's table/column list is a proposal/reference, not proof of live state.

## Safe way to inspect

Preferred: in the Supabase Dashboard for the correct project, open SQL Editor and run only the catalog `SELECT`s below inside a read-only transaction. These queries inspect metadata and policy definitions; they do not select application rows or change the database. Use the result privately in the dashboard. Do not run migrations, DML, grants, policy editor actions, or trigger/function edits in this step. Do not paste credentials or raw Auth records into chat.

```sql
BEGIN TRANSACTION READ ONLY;

-- Columns, types, nullability, and defaults for the feature tables.
SELECT table_schema, table_name, ordinal_position, column_name, data_type,
       udt_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = ANY (ARRAY[
    'users', 'profiles', 'roles', 'user_roles', 'companies', 'jobs',
    'job_applications', 'job_skills', 'saved_jobs', 'skills', 'user_skills',
    'courses', 'lessons', 'course_enrollments', 'lesson_progress',
    'notifications', 'user_projects'
  ])
ORDER BY table_name, ordinal_position;

-- Primary, unique, foreign-key, and check constraint definitions.
SELECT n.nspname AS schema_name, t.relname AS table_name, c.conname AS constraint_name,
       c.contype AS constraint_type, pg_get_constraintdef(c.oid, true) AS definition,
       c.condeferrable AS is_deferrable, c.condeferred AS initially_deferred
FROM pg_constraint c
JOIN pg_class t ON t.oid = c.conrelid
JOIN pg_namespace n ON n.oid = t.relnamespace
WHERE n.nspname = 'public'
  AND t.relname = ANY (ARRAY[
    'users', 'profiles', 'roles', 'user_roles', 'companies', 'jobs',
    'job_applications', 'job_skills', 'saved_jobs', 'skills', 'user_skills',
    'courses', 'lessons', 'course_enrollments', 'lesson_progress',
    'notifications', 'user_projects'
  ])
ORDER BY t.relname, c.contype, c.conname;

-- Index definitions (including unique and partial indexes).
SELECT schemaname, tablename, indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename = ANY (ARRAY[
    'users', 'profiles', 'roles', 'user_roles', 'companies', 'jobs',
    'job_applications', 'job_skills', 'saved_jobs', 'skills', 'user_skills',
    'courses', 'lessons', 'course_enrollments', 'lesson_progress',
    'notifications', 'user_projects'
  ])
ORDER BY tablename, indexname;

-- Is RLS enabled/forced on every feature table?
SELECT n.nspname AS schema_name, c.relname AS table_name,
       c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind IN ('r', 'p')
  AND c.relname = ANY (ARRAY[
    'users', 'profiles', 'roles', 'user_roles', 'companies', 'jobs',
    'job_applications', 'job_skills', 'saved_jobs', 'skills', 'user_skills',
    'courses', 'lessons', 'course_enrollments', 'lesson_progress',
    'notifications', 'user_projects'
  ])
ORDER BY c.relname;

-- Exact policy role, command, USING expression, and WITH CHECK expression.
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename = ANY (ARRAY[
    'users', 'profiles', 'roles', 'user_roles', 'companies', 'jobs',
    'job_applications', 'job_skills', 'saved_jobs', 'skills', 'user_skills',
    'courses', 'lessons', 'course_enrollments', 'lesson_progress',
    'notifications', 'user_projects'
  ])
ORDER BY tablename, policyname;

-- User table grants (does not reveal application rows).
SELECT table_schema, table_name, grantee, privilege_type, is_grantable
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name = ANY (ARRAY[
    'users', 'profiles', 'roles', 'user_roles', 'companies', 'jobs',
    'job_applications', 'job_skills', 'saved_jobs', 'skills', 'user_skills',
    'courses', 'lessons', 'course_enrollments', 'lesson_progress',
    'notifications', 'user_projects'
  ])
ORDER BY table_name, grantee, privilege_type;

-- Non-internal triggers on feature tables and Auth users; definitions identify
-- timing/events and function names without dumping function source by default.
SELECT event_object_schema, event_object_table, trigger_name,
       action_timing, event_manipulation, action_statement
FROM information_schema.triggers
WHERE (event_object_schema = 'public' AND event_object_table = ANY (ARRAY[
         'users', 'profiles', 'roles', 'user_roles', 'companies', 'jobs',
         'job_applications', 'job_skills', 'saved_jobs', 'skills', 'user_skills',
         'courses', 'lessons', 'course_enrollments', 'lesson_progress',
         'notifications', 'user_projects'
       ]))
   OR (event_object_schema = 'auth' AND event_object_table = 'users')
ORDER BY event_object_schema, event_object_table, trigger_name, event_manipulation;

COMMIT;
```

If the SQL editor rejects explicit transactions, use the Dashboard's table/relationship/index and RLS policy views for a manual read-only inspection. Do not switch to writes to “test” a policy. For trigger behavior, first record trigger names and function names. Inspect a trigger function's body privately only if needed; never share a raw body until checking that it contains no embedded credentials or private data. Pay special attention to `SECURITY DEFINER`, `search_path`, `auth.uid()`/identity mapping, and DELETE functions returning `OLD` where appropriate.

## Feature-by-feature metadata checklist

The fields under “application currently expects / plan documents” are **not verified live schema**. Constraint/index/policy entries are requirements to inspect or validate, not statements that those objects exist or proposed migration names.

| Feature | Table(s) and fields currently expected/documented | Relationship, constraint, and index evidence needed | RLS and trigger evidence needed |
|---|---|---|---|
| Profiles | `profiles`: current service selects `id, display_name, avatar_url, bio, country, city, preferred_language, created_at, updated_at`; plan documents same set. | Actual PK/unique key for `id`; actual FK target for `id` (Auth UUID versus public user key); defaults and update timestamp mechanism. Index on PK if present. | SELECT own profile; INSERT own identity; UPDATE own row; no cross-user access. Inspect Auth signup trigger/function for profile creation and duplicate handling. Do not assume `id` references `auth.users(id)`. |
| Skills | `skills`: current UI selects `id,name,category`; `user_skills`: current UI expects `user_id,skill_id,proficiency`. Plan describes skill IDs and proficiency. | PKs; FK targets for both user and skill IDs; unique `(user_id, skill_id)` to prevent duplicates; check/enum definition for proficiency; indexes for user lookup and catalog ordering. Confirm whether user key is Auth UUID or `public.users.id`. | Public/authenticated catalog SELECT; owner-only link SELECT/INSERT/UPDATE/DELETE; no way for users to self-mark “verified” skills. No trigger known; inspect for timestamps/verification side effects. |
| Applications | Plan documents `job_applications`: `id, job_id, applicant_id, cover_letter, resume_url, status, applied_at, updated_at`. | Verify each field/type/default, FK targets for job and applicant, unique `(job_id, applicant_id)` if one application per job, status check/enum, indexes for applicant history and employer job/status queries. Resolve applicant mapping (Auth UUID vs `users.id`). Inspect CV storage bucket/object relationship separately. | Applicant can create/read only own application; company personnel can read/review only applications attached to jobs owned by their company; no unrelated company/applicant access; allowed status transitions must be evidenced. Inspect notification triggers and timestamp triggers. |
| Saved jobs | Plan documents `saved_jobs`: `user_id, job_id`. | Verify FK targets and types; unique `(user_id, job_id)`; indexes for user list and job joins. | Owner-only select/insert/delete; no other user's saved list. No trigger needed unless actual schema defines one. |
| Learning enrollment | Plan documents `course_enrollments`: `course_id,user_id,enrolled_at,completed_at`. | Verify PK/unique `(user_id,course_id)`, FK targets, timestamp defaults, indexes by user and course. | Learner can read/insert/delete own enrollment only; course access must respect published status. Inspect all triggers, especially the plan-flagged DELETE trigger and whether its function returns `OLD` correctly. Instructor/admin access must be explicit and owner-scoped. |
| Lesson progress | Plan documents `lesson_progress`: `lesson_id,user_id,completed_at`. | Verify unique `(user_id,lesson_id)` if one progress row per lesson/user; FKs to lessons and actual user key; indexes by user and lesson. | Learner can read/upsert only own progress; lesson must belong to an accessible published/enrolled course according to verified policy; inspect completion/timestamp triggers. |
| Notifications | Plan documents `notifications`: `id,user_id,title,message,link_url,read_at,created_at`. | Verify required/null/default fields, user FK, index `(user_id, created_at)` and unread lookup index if needed. Check link type/length constraints. | Recipient-only SELECT and UPDATE limited to read fields; prevent users from inserting arbitrary system notifications or changing recipient/title/message. Inspect trigger/event generation and whether it runs with elevated privileges. |
| Projects | Plan documents `user_projects`: `id,user_id,title,description,project_url,repository_url,visibility,created_at,updated_at`. | Verify PK, user FK target, `visibility` default and check/enum values, indexes for owner listing and public visibility. | Owner-only full CRUD; public SELECT only where visibility is explicitly public; test policy composition (permissive policies OR together). Inspect visibility-related triggers/views. The plan already flags this policy as a risk. |
| Company management | Plan documents company fields: `id,owner_id,name,slug,description,website,logo_url,country,city,verification_status,created_at,updated_at`; jobs fields include `id,company_id,title,description,employment_type,workplace_type,city,country,application_url,status,published_at,expires_at`. Public query fields for jobs/company were previously accepted as recorded in the audit. | Verify `owner_id` user target; `jobs.company_id → companies.id`; actual unique slug constraint, status checks, and indexes on owner, company, published status, and expiry. Verify other real fields before employer CRUD. | Company owner can manage only their own company and jobs; publication must require verified company; only admin/authorized workflow may change verification status; employer application access must join through owned company/job. Inspect all related triggers/functions. |
| Admin | Plan references `users`, `roles`, and `user_roles`; prior plan text describes `users.id`/`auth_id`, but none of this is live verified. | Inspect actual role keys/unique constraints, user-to-Auth mapping, role assignment FK targets, and role-name uniqueness before identifying any administrator. | Inspect role-table RLS, every admin policy, helper function and `SECURITY DEFINER` behavior. Verify denial for normal users without changing the existing admin assignment. Do not infer admin from profile fields or user-editable metadata. |

### Indexes to assess (not assumed to exist)

First read the actual index definitions above. Against the real query patterns, check for suitable indexes on profile primary key; skill catalog name and user-skill user key; jobs company/status/published/expiry; companies owner and unique slug; applications applicant/time and job/status; saved jobs owner and unique user/job; enrollment owner/course uniqueness; progress owner/lesson uniqueness; notifications owner/time and optionally unread rows; projects owner/time and public visibility. Existing equivalent/composite/partial indexes may already cover these paths. Do not add indexes until the live definitions and query plans are reviewed.

## Admin identity check without changing it

Use Dashboard **Authentication → Users** only to locate the existing administrator privately. Do not copy the email or UUID into chat. Read the actual columns/FKs from `users`, `roles`, and `user_roles` first, then use a read-only query scoped to the known admin UUID to verify its existing role assignment and Auth mapping. If the mapping cannot be unambiguously joined without guessing, stop and ask an authorized project owner to confirm it in the Dashboard. Do not insert, update, delete, reset, or promote any account/role.

## Safest implementation order after metadata is available

1. Confirm Auth UUID-to-app-user mapping, profile/signup trigger, and profile/skill tables and policies; then test own-row reads with an existing normal-user session.
2. Verify jobs/company ownership and approved publishing, then saved-job key/owner policies.
3. Verify application uniqueness, applicant/employer scoping, status rules, and private CV storage before application features.
4. Verify course/lesson publication, enrollment and progress uniqueness/ownership, and trigger correctness before “My Learning.”
5. Verify notification recipient scoping and trusted event creation.
6. Verify project visibility policy composition and private-by-default enforcement.
7. Verify company ownership and admin mapping/server/database enforcement before company dashboards or admin tools. Keep the existing admin account unchanged.

For write-policy verification without modifying production records, use policy-definition inspection first. Any end-to-end insert/update/delete test belongs in a separate staging project with disposable users/records and the same policies; no such test was run here.
