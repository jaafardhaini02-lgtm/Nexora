NEXORA — COMPLETE MASTER PLAN
Version 1.0
1. Mission
Build Nexora as a professional, secure, responsive, multilingual platform connecting job seekers/students, employers, instructors, and administrators. Core value: discover relevant jobs, understand skill gaps, find learning resources, build a professional profile, and manage applications and learning. Start with Lebanon but support international users.
2. Existing project
Project root: C:\Users\jaafa\Desktop\Nexora\my-website
Stack: React, Vite, Express (server.js), Supabase Auth/PostgreSQL.
Scripts include npm run dev, npm run server, npm run build, npm run lint, and npm run preview.
Preserve existing landing page, navbar, Arabic/English toggle, search UI, current styling, /api/health, and /api/supabase-test. Inspect files before changing them; some existing files may be incomplete.
3. Non-negotiable rules
1. Audit the repository before editing.
2. Preserve existing functionality and make targeted changes; do not rewrite working code without reason.
3. Never reset, drop, truncate, recreate, or overwrite existing database tables or data.
4. Never disable or weaken RLS policies to make a feature work.
5. Preserve the existing administrator Auth UID, account, and user/role linkage.
6. Never request passwords or service-role keys in chat; never commit secrets.
7. Never expose the Supabase service-role key in frontend code. Frontend uses only the public anon/publishable key with correct RLS.
8. Verify tokens and enforce permissions on the server; never trust a browser-supplied user ID as identity.
9. Validate inputs, use safe data access, rate-limit sensitive endpoints where appropriate, and avoid leaking private information in errors/logs.
10. CVs and private projects are private by default.
11. Never invent users, jobs, statistics, ratings, verification, AI analysis, learning links, or rejection reasons.
12. No paid services are required for the initial release.
13. Avoid duplicate code, duplicate clients, unnecessary dependencies, unnecessary abstractions, unused files, and giant components.
14. Do not implement automatic job applications in the first release.
15. Record progress and blockers in docs/IMPLEMENTATION_STATUS.md.
16. Before changing schema, triggers, storage permissions, or RLS, inspect existing definitions and document the proposed change. Prefer additive, backward-compatible migrations. Never perform destructive SQL.
4. Architecture
Preferred flow: React UI → frontend service/API client → Express REST API → verified authentication/authorization → validation/business logic → Supabase/PostgreSQL.
Pages compose screens; components are reusable UI; contexts hold shared auth/language/theme state; services centralize requests; backend enforces validation and permissions; database/RLS enforce data boundaries. Reuse sound existing conventions. Do not create duplicate Supabase clients or competing API layers.
5. Existing database — preserve and audit
Known existing tables (17), all with RLS enabled:
users, profiles, roles, user_roles, companies, jobs, job_applications, job_skills, saved_jobs, skills, user_skills, courses, lessons, course_enrollments, lesson_progress, notifications, user_projects.
Known schema details (verify live schema before relying on these):
- users: bigint id without default, name, email, UUID auth_id, text role default user.
- profiles: UUID id, display_name, avatar_url, bio, country, city, preferred_language default en, timestamps.
- companies: UUID id, owner_id, name, slug, description, website, logo_url, country, city, verification_status default pending, timestamps.
- jobs: UUID id, company_id, title, description, employment_type default full_time, workplace_type default on_site, location, salary, currency, application_url, status default draft, published_at, expires_at, timestamps.
- job_applications: UUID id, job_id, applicant_id, cover_letter, resume_url, status default submitted, applied_at, updated_at.
- job_skills: job_id UUID, skill_id bigint, is_required default true.
- saved_jobs: user_id, job_id; skills: bigint id, name, category; user_skills: user_id, skill_id, proficiency default beginner.
- courses: UUID id, nullable instructor_id, title, description, language default en, level default beginner, status default draft, timestamps.
- lessons: UUID id, course_id, title, content, resource_url, position default 1, created_at.
- course_enrollments: course_id, user_id, enrolled_at, completed_at; lesson_progress: lesson_id, user_id, completed_at.
- notifications: UUID id, user_id, required title and message, link_url, read_at, created_at.
- user_projects: UUID id, user_id, title, description, project_url, repository_url, visibility default private, timestamps.
  Known foreign keys include job→company, applications→job, job_skills→job/skill, saved_jobs→job, lessons→course, course_enrollments→course, lesson_progress→lesson, and user_roles→users/roles. Inspect actual constraints before proposing any additions.
  Audit: (a) course_enrollments DELETE trigger may return NEW instead of OLD; (b) course/lesson trigger authorization may be incomplete; (c) user_projects visibility RLS may not enforce visibility. Verify actual definitions before changes. Initial companies/jobs/applications counts were zero and skills query returned empty; re-check current data. Do not seed fake production data.
  Public jobs must require jobs.status = 'published' AND an approved/verified associated company.
6. Roles
- Guest: public jobs, companies, published courses.
- Job seeker/student: own profile, skills, projects, CV, saved jobs, applications, enrollments, progress, notifications.
- Company owner/recruiter: only authorized company, jobs, and applications for those jobs.
- Instructor: only courses/lessons they own or are authorized to manage.
- Administrator: authorized platform management, company verification, moderation.
  Never rely only on frontend role flags. Prevent self-escalation.
7. Design system
Professional, calm, trustworthy, modern; not flashy or cluttered.
Light palette:
- Navy #172B49; deep navy #102039; blue #315BC7; bright blue #4778E8; soft blue #EEF3FF.
- Purple #8B6BD6; soft purple #F3EEFF; green #2F9475; soft green #EAF7F1.
- Background #FFFFFF; secondary background #F6F8FC; text #172B49; secondary text #64748B; muted text #8290A5; borders #E2E8F0.
- Success #18794E; warning #A15C07; error #B42318; info #315BC7.
Dark palette:
- Background #0B1220; secondary #111B2E; card #162238; elevated surface #1B2A42.
- Text #F1F5F9; secondary text #B3C0D3; muted text #8B9BB2; borders #2A3A53.
- Blue #7CA0FF; purple #B39AF2; green #65C9A6.
Typography: Inter/Segoe UI/Arial for Latin; Tajawal or Noto Sans Arabic/Tahoma for Arabic. Use shared CSS variables for colors, spacing, typography, radii, borders, shadows, and transitions. Consistent buttons/forms/cards/badges/menus/dialogs. Include focus, hover, disabled, loading, success, error, and empty states. Good contrast, keyboard focus, semantic HTML, reduced-motion support. Avoid fake stats and excessive gradients/animations.
8. Arabic, English, themes, responsiveness
- Full Arabic and English translation across all pages, not just navbar.
- Set correct lang and dir values; Arabic uses RTL and English uses LTR.
- All navigation, spacing, forms, menus, icons, and layouts must work in both directions.
- Persist language preference and light/dark theme; initially respect system theme.
- Mobile-first support for phones, tablets, laptops, and wide screens.
- Test long Arabic labels, errors, dialogs, tables, and overflow.
- All controls must have accessible labels and keyboard support.
9. Required features
Landing page
Professional explanation, real links, calls to action, job/skill/location search, opportunities and learning sections. Search must actually query/filter results or show a clear empty/error state, not merely scroll while pretending to search. No fabricated statistics/testimonials/jobs.
Authentication
Register, login, logout, session restoration, protected routes, validation, loading/error states, expired-session handling, and safe token use. Preserve existing admin account/linkage. Implement password reset only if current configuration supports it.
Profile, skills, CV, projects
Profile editing for name/display name, avatar, bio, country, city, language. Add/remove skills and proficiency. Distinguish self-reported skills from verified skills. Projects include title, description, project/repository URL, and visibility. Enforce private/public visibility. CV/file storage private by default; validate file type and size; never expose public CV URLs.
Jobs
Real public job listing/detail pages; search/filter by keyword, skill, location, employment/workplace type where supported; pagination/sorting as appropriate; save/unsave; only published jobs from approved companies are public; drafts, expired and rejected jobs are not public. Do not fabricate jobs.
Companies
Company profile/dashboard and verification status. Company owners manage only their own companies/jobs. Employers can draft/edit/publish/archive jobs subject to authorization and verification. Applications visible only to authorized company personnel. Only admins/authorized workflow can verify companies. No fake verification badges.
Applications
Apply once per job, cover letter and private CV reference, user's application history, real status labels, employer review for own jobs only. Existing statuses include submitted, reviewing, shortlisted, accepted, rejected unless schema says otherwise. Record timestamps and notify on meaningful status changes. Never expose applicants to unrelated companies. Do not claim to know rejection reasons unless explicitly recorded and authorized.
Matching and learning recommendations
Start with explainable rule-based matching using actual skills, preferences, location, and job requirements. Separate required from preferred skills and show missing skills clearly. Do not invent AI scores or claim AI ran when it did not. No paid AI service. Handle empty skills data gracefully and provide a maintainable skill-management path.
Learning
Show published courses only. Course detail, ordered lessons, enrollment, “My Learning,” lesson progress and completion. Instructors manage only authorized courses/lessons. Draft courses/lessons are private. Verify enrollment and access. Link skill gaps to real configured learning resources; never invent URLs. Audit related triggers/policies before modifying them.
Notifications
List own notifications, mark read and mark all read if appropriate, safe relevant links, and notifications for supported events. Users cannot read/update/delete another user's notifications.
Administration
Protected admin dashboard with real counts and records, company verification and appropriate moderation. Preserve existing administrator mapping. Never grant admin rights through a client-editable profile field.
10. Auto-apply restriction
Automatic job applications are NOT part of the first release. If considered later, require explicit user approval, user-defined/preapproved conditions and content, max 20 applications/day, duplicate prevention, transparent logs, immediate pause/edit/disable, no bypass of CAPTCHAs/access controls/external protections, block missing mandatory qualifications/licenses/required experience, allow preferred-skill gaps only if mandatory requirements are met, and exclude unclear requirements. Never submit without approved user content and authorization.
11. Repository structure
Adapt to existing code; do not create duplicates. Reasonable responsibilities: src/components/, src/pages/, src/context/, src/services/, and only if needed src/hooks/, src/utils/, src/assets/. Existing files may include Navbar/Footer/LanguageSwitcher/ProtectedRoute/LoadingState/ErrorMessage, pages for Home/Login/Register/Jobs/JobDetails/Applications/SavedJobs/Profile/Companies/CompanyDashboard/CompanyJobs/Learning/CourseDetails/MyLearning/Projects/Notifications/AdminDashboard, services for API/auth/jobs/companies/profiles/applications/courses/skills/notifications, and Auth/Language contexts. Verify actual files before editing; this list is not a request to duplicate or overwrite them.
12. Sequential implementation phases
Phase 0 — Audit
0.1 Inspect repository tree and relevant source files.
0.2 Inspect package.json, Vite, Express, routes, contexts, services, styles, environment variable names.
0.3 Identify working features, stubs, broken imports, duplicated logic, build/lint issues.
0.4 If access is available, inspect Supabase schema, RLS, triggers/functions, storage, Auth mapping.
0.5 Confirm administrator linkage without changing it.
0.6 Write audit and minimal-change plan to docs/IMPLEMENTATION_STATUS.md.
0.7 Do not edit files during the initial audit.
Phase 1 — Foundation/auth
1.1 Preserve Vite/React and Express startup.
1.2 Keep /api/health and /api/supabase-test working.
1.3 Safely load env variables and create .env.example with names only, no secrets.
1.4 Ensure one browser Supabase client and no service-role key in frontend.
1.5 Complete auth state, registration, login, logout, session restoration, validation/loading/errors.
1.6 Protect routes and avoid flashing protected content before session initialization.
1.7 Verify tokens and authorize protected backend routes.
1.8 Link/create user/profile records compatibly without duplicates.
1.9 Preserve administrator access.
1.10 Test auth, refresh, logout, expired session and route protection.
Phase 2 — App shell/profile
2.1 Complete navigation/footer/routes and not-found behavior if needed.
2.2 Complete Arabic/English, RTL/LTR, theme persistence.
2.3 Complete profile editing and ownership.
2.4 Complete skills/proficiency and verified/self-reported distinction.
2.5 Complete project CRUD and privacy rules.
2.6 Add loading/empty/validation/error states.
2.7 Test mobile and desktop.
Phase 3 — Jobs
3.1 Real public listing/search/pagination.
3.2 Enforce published + verified-company visibility.
3.3 Job details.
3.4 Real keyword/location/skill filters where supported.
3.5 Saved jobs.
3.6 Employer draft/create/edit/publish/archive with ownership checks.
3.7 Test drafts, unverified companies, expired jobs, empty data, filters and authorization.
Phase 4 — Companies
4.1 Real company list/details.
4.2 Company dashboard and ownership.
4.3 Verification request/status.
4.4 Admin-only approval/rejection.
4.5 Block public jobs until company approved.
4.6 Test cross-company denial and admin verification.
Phase 5 — Applications/matching
5.1 Secure submission.
5.2 Duplicate prevention.
5.3 Private CV handling.
5.4 User application history/status.
5.5 Employer review/status updates only for own jobs.
5.6 Notifications for status changes.
5.7 Explainable rule-based matching and skill gaps.
5.8 No automatic applications in this release.
5.9 Test duplicate submissions, privacy, required skills, empty data.
Phase 6 — Learning
6.1 Published courses and details.
6.2 Ordered lessons and access checks.
6.3 Enrollment and My Learning.
6.4 Progress/completion.
6.5 Instructor ownership checks.
6.6 Audit/fix triggers and policies only after understanding them.
6.7 Real resources for skill gaps.
6.8 Test drafts, enrollment ownership, lesson access, progress.
Phase 7 — Notifications
7.1 Own notification list.
7.2 Mark-read/mark-all-read.
7.3 Supported event notifications.
7.4 API and RLS recipient ownership.
7.5 Test cross-user denial.
Phase 8 — Admin
8.1 Protected dashboard with real data.
8.2 Company verification.
8.3 Appropriate moderation.
8.4 Preserve admin account/linkage.
8.5 Test admin authorization and non-admin denial.
Phase 9 — Integration/UX
9.1 Connect all visible controls to real behavior.
9.2 Remove dead links and misleading placeholders.
9.3 Standardize loading/empty/success/error states.
9.4 Verify translations, RTL/LTR, themes, accessibility and responsiveness.
9.5 Remove fake metrics/claims.
Phase 10 — Security/release
10.1 Run npm run build.
10.2 Run npm run lint.
10.3 Run frontend/backend and test main journeys.
10.4 Test guest, user, company owner, instructor, admin permissions where possible.
10.5 Review RLS/API for IDOR, privilege escalation, data leaks and cross-company access.
10.6 Verify secrets are absent from frontend bundles, source control, logs and docs.
10.7 Verify CVs/private projects are not public.
10.8 Check validation, upload limits if applicable, safe errors and rate limiting.
10.9 Fix regressions.
10.10 Document manual Supabase configuration needed without requesting secrets.
10.11 Record actual test results and remaining blockers.
13. Minimum testing checklist
- Build and lint.
- Start frontend and backend.
- Landing page/navigation, language/RTL, theme.
- Auth/session/logout.
- Public jobs only from verified companies and published status.
- Apply and duplicate prevention.
- Private profile/project/CV.
- Cross-company access denied.
- Cross-user applications/notifications denied.
- Instructor cannot manage another instructor's course.
- Non-admin cannot perform admin actions.
- Empty tables show empty states rather than fabricated data.
- Existing health and Supabase test endpoints still work.
  If live Supabase access is unavailable, do not claim RLS/database integration was verified; document what was tested locally and what needs manual verification.
14. Progress file
Maintain docs/IMPLEMENTATION_STATUS.md with current phase/task, completed and remaining checkboxes, files changed and reasons, commands/tests and actual results, security/database changes, bugs/blockers, and manual configuration. Update it after every meaningful task. Never claim completion without testing.
15. Definition of done
Working existing functionality preserved; core journeys work with real data; auth and permissions secure; only published jobs from verified companies public; profiles/skills/projects/saved jobs/applications work; company and instructor ownership enforced; learning/progress and notifications work; admin protected and preserved; Arabic/English and RTL/LTR complete; themes and responsive layouts work; build/lint results documented; RLS not weakened and database not reset; remaining limitations documented honestly.
16. Instructions to Codex
Read this entire docs/plan.md before implementation. Work in the existing repository. First inspect and document the audit in docs/IMPLEMENTATION_STATUS.md without modifying files. Then implement tasks in order, testing every meaningful change. Do not stop after the audit or Phase 1; continue through all feasible phases. Do not repeatedly ask the owner to restate requirements.
Before changing database policies, triggers, schema, or storage, inspect their current definitions and document the intended change. Never reset the database, delete tables/data, disable RLS, weaken policies, or alter existing administrator linkage.
If a service, credential, or permission is missing, do not fabricate success or expose secrets. Complete unrelated work and document the exact blocker and minimal safe manual steps. At the end, summarize features implemented, files changed, tests actually run/results, security/database changes, and remaining blockers.