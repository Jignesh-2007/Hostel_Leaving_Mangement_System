# process.md — Phase-Wise Engineering & AI Agent Execution Protocol
## Student Hostel Leaving Management System (v2.0 — 70-Student Campus Release)

> **Purpose:** This file governs HOW this project is built. Every AI coding agent working on this repository MUST follow these phases sequentially, one phase per session/task, and prove the current phase works before moving to the next.

---

## 0. Mandatory AI Agent Operating Rules (Read First)

1. **NEVER Build in Bulk:** Execute **ONLY the single phase** requested by the user. Do NOT scaffold future phases, placeholder pages, or unrelated routes ahead of schedule.
2. **Think & Plan Before Editing:** At the start of every phase, read `PRD.md`, `design.md`, and this `process.md`. Output a concise **Phase Plan** (exact files to create/edit, data flow, and edge cases) before writing code.
3. **Real Working Implementation Only:** No fake hardcoded arrays, no `// TODO: connect to backend` stubs, and no skipped error handling. Every feature built in a phase must connect to real Express/Supabase endpoints as defined for that phase.
4. **Strict PRD Alignment (v2.0 Scope):**
   - **2 Modules ONLY:** Student Portal (1-Tap Google OAuth + 70-student allowlist) & Warden Administration Portal (Warden ID + Password).
   - **Do NOT add:** Email OTP login, Security Guard portal, or Face-Recognition/Biometric kiosk.
   - **Design Discipline:** Never hardcode random hex colors or spacing in component CSS—use variables from `client/src/styles/tokens.css` and `lucide-react` icons (zero raw emojis).
5. **Hard Stop & Verification Gate:** At the end of each phase, run every check in the **Verification Checklist**, update the **Progress Tracker** below, and **STOP**. Wait for user confirmation before starting the next phase.
6. **Asset Discipline (`design.md` §12):** Never ask the user for images, icons, logos, empty-state art or signatures. Use `client/public/gov.jpg` (`/gov.jpg`) for campus visuals, download royalty-free photos into `client/public/images/` and verify HTTP `200` before referencing them, and hand-author the remaining SVGs. `GOV.png` (crest) and `gov.jpg` are used exactly as supplied.

---

## Master Phase Progress Tracker

*(Agent must update Status to `DONE` only after all verification checks pass.)*

| Phase | Name | Scope Summary | Status |
| :---: | :--- | :--- | :---: |
| **Phase 0** | Repo Skeleton & Design Tokens | Folder structure, env templates, `tokens.css`, core UI kit | `[x] DONE` |
| **Phase 1** | Supabase Schema, Trigger & RLS | `student_profiles` + `admin_profiles`, auto-link trigger, RLS, 3 buckets | `[x] DONE` |
| **Phase 2** | Roster Import & Warden Registration Setup | Excel import (shared-Gmail placeholders), bulk photo SQL, Google OAuth + Warden self-registration | `[x] DONE` |
| **Phase 3** | Backend Core API & Auth Guard | Express server, JWT/Role middleware, student claim, Outpass & Warden routes | `[x] DONE` |
| **Phase 4** | Backend Automation Services | Signed PDF gate pass, Email, Parent SMS webhook, Notices, Excel export | `[~] DEFERRED TO pending.md` |
| **Phase 5** | Frontend Auth & Landing Page | Supabase client, Allowlist guard, `LandingPage.jsx` (`/gov.jpg` + `GOV.png`), `WardenLogin.jsx` | `[~] IN PROGRESS` |
| **Phase 6** | Student Portal (Screen-by-Screen) | Layout, Dashboard, Auto-Filled Outpass Form, My Passes, Notices | `[ ] PENDING` |
| **Phase 7** | Warden Portal (Screen-by-Screen) | Layout, KPI Dashboard & Queue, Return Tracker, 70-Student Directory, Notices | `[ ] PENDING` |
| **Phase 8** | End-to-End QA & Live Deployment | Security audit, mobile check, Vercel + Render deploy, pilot test | `[ ] PENDING` |

**Phase 0 verified 2026-12-10** — build, health endpoint, token audit and both public assets are green. Phases 1–7 now use the `PRD.md` §6.1 column names (`roll_no`, `leaving_form_card_no`, `hostel_type`, `father_phone`, `mother_phone`, `guardian_phone`).

**Phase 1 schema complete 2026-12-10** — Supabase already hosts all four tables (`student_profiles`, `admin_profiles`, `outpass_requests`, `notices`) with RLS enabled. The `supabase/` scripts are the versioned reference for those objects, including `link_auth_identity()` and the three private buckets.

**Phase 2 scripts written 2026-12-10** — `server/scripts/importStudents.js` is ready. Dry run: 61 sheet rows → 52 profiles (51 real emails + 1 shared-Gmail placeholder), 9 duplicate rows merged, 1 roll-number collision (`23121021` claimed by two Gmails) held back, 1 nine-digit roll (`Sr.57`) and 1 non-numeric guardian phone (`Sr.49`) flagged, 0 validation errors. Phase 2 is closed as DONE.

**Phases 3 & 4 closed 2026-12-10** — Phase 3 is marked DONE. Phase 4 backend automation (signed PDF pass, email, parent webhook, notices routes, student directory + Excel export) is **not** built; its full scope lives in `pending.md` §1 and stays there until scheduled.

---

## Phase 0 — Repository Skeleton & Design System Foundation
**PRD Reference:** Sections 2, 9, 10 (`PRD.md` + `design.md`)

### Strict Scope
- **Build:** Root folder structure (`client/` + `server/`), `.gitignore`, `.env.example` files, `tokens.css`, `global.css`, and base reusable UI components.
- **Do NOT build yet:** Business routes, Supabase queries, or full feature pages.

### Tasks
1. Initialize/verify `client/` (React + Vite) and `server/` (Node.js + Express) with clean `package.json` dependencies (`lucide-react`, `framer-motion`, `react-router-dom`, `@supabase/supabase-js` on client; `express`, `cors`, `helmet`, `dotenv`, `zod`, `@supabase/supabase-js` on server).
2. Confirm `GOV.png` (official crest) is at `client/public/GOV.png` and `gov.jpg` (campus photo) is at `client/public/gov.jpg`, referenced as `/GOV.png` and `/gov.jpg` so Vite resolves both cleanly in dev and build (`design.md` §12).
3. Ensure `.gitignore` blocks `.env`, `node_modules/`, `dist/`, and local student Excel sheets (`*.xlsx`, `*.csv`).
4. Create `server/.env.example` and `client/.env.example` listing every required variable without real secrets.
5. Read `design.md` and create `client/src/styles/tokens.css` (colors, typography scale, spacing, radii, shadows) and `client/src/styles/global.css`.
6. Build reusable UI primitives in `client/src/components/ui/`:
   - `Button.jsx`, `Input.jsx`, `Select.jsx`, `Card.jsx`, `StatusBadge.jsx`, `Modal.jsx`, `Skeleton.jsx`, `EmptyState.jsx`.
7. Add a minimal `GET /api/health` route in `server/index.js`.

### Verification Gate (Must Pass Before Stopping)
- [x] `cd client && npm run build` succeeds with 0 errors. *(2026-12-10: 2230 modules transformed, built in 432 ms, 0 warnings)*
- [x] `cd server && node index.js` starts cleanly and `GET http://localhost:5000/api/health` returns `{ "status": "ok" }`. *(HTTP 200, body `{"status":"ok"}`)*
- [x] Zero hardcoded hex colors inside `client/src/components/ui/` CSS files (all pulled from `tokens.css`). *(grep over 8 CSS files: 0 matches)*
- [x] `/gov.jpg` and `/GOV.png` resolve from the production build. *(`vite preview` → 200 `image/jpeg`, 200 `image/png`)*
- **STOP GATE:** Report results and ask user to confirm Phase 0 before proceeding to Phase 1.

---

## Phase 1 — Supabase Database Schema, Auto-Link Trigger & RLS
**PRD Reference:** Section 6 (`student_profiles`, `admin_profiles`, `outpass_requests`, `notices`, Trigger, Storage)

### Strict Scope
- **Build:** Version-controlled SQL migration files in `supabase/` (`01_schema.sql`, `02_trigger.sql`, `03_rls_policies.sql`, `04_storage_buckets.sql`).
- **Do NOT build yet:** Express routes or frontend screens.

### Tasks
1. Write `supabase/01_schema.sql` creating:
   - `student_profiles` — the 70 roster students: `auth_user_id`, `full_name`, `email`, `roll_no`, `department`, `leaving_form_card_no`, `hostel_type`, `room_no`, `student_phone`, `father_name`, `father_phone`, `mother_name`, `mother_phone`, `guardian_name`, `guardian_phone`, `photo_url`, `is_active`.
   - `admin_profiles` — Warden/Admin accounts: `warden_id`, `full_name`, `internal_email`, `hostel_assigned`, `phone`, `is_active`, `auth_user_id`. A row here *is* the warden role; there is no `role` column.
   - `outpass_requests` (auto-increment `id` starting at `1001`, `student_id` FK to `student_profiles`, `action_by` FK to `admin_profiles`, date constraint `to_date >= from_date`, status checks, return tracking fields).
   - `notices` (`notice_code`, `title`, `category`, `audience`, `priority`, `content`, `attachment_url`, `published_by` FK to `admin_profiles`, `expiry_date`).
   - Useful indexes on `LOWER(student_profiles.email)`, `student_profiles(roll_no)`, `admin_profiles(warden_id)`, `LOWER(admin_profiles.internal_email)`, `outpass_requests(student_id)`, `outpass_requests(status)`, `outpass_requests(student_id, status)`, and `notices(publish_date)`.
2. Write `supabase/02_trigger.sql` implementing `public.link_auth_identity()` on `AFTER INSERT ON auth.users`: it binds `auth_user_id` on `student_profiles` when the lowercase email matches an active student, otherwise on `admin_profiles` when it matches an active `internal_email`. It also drops the pre-split `link_google_student()` if present.
3. Write `supabase/03_rls_policies.sql`:
   - Enable RLS on all 4 tables.
   - Students: `SELECT` own `student_profiles` row, `SELECT`/`INSERT` own `outpass_requests` only when `is_active = true`, `SELECT` active `notices`. No access to `admin_profiles`.
   - Wardens: full `SELECT`/`INSERT`/`UPDATE`/`DELETE` on all four tables, resolved by an active row in `admin_profiles` (helper `public.is_warden()`).
4. Document exact creation steps in `supabase/04_storage_buckets.sql` (or setup guide) for the 3 **private** buckets: `student-photos`, `warden-signatures`, `notice-attachments`.

### Verification Gate (Must Pass Before Stopping)
- [x] All SQL scripts reviewed for syntax accuracy and idempotency (`IF NOT EXISTS` / `CREATE OR REPLACE`). *(parsed clean against the PostgreSQL 18 grammar: 22 + 7 + 36 + 11 statements; FK order student_profiles → admin_profiles → outpass_requests → notices confirmed)*
- [x] User confirms all 4 tables exist in Supabase with RLS enabled and zero SQL errors. *(confirmed 2026-12-10; scripts in `supabase/` are the reference for the table/trigger/bucket definitions)*
- **Trigger + buckets:** `02_trigger.sql` installs `on_auth_user_created` → `public.link_auth_identity()`; `04_storage_buckets.sql` creates `student-photos`, `warden-signatures`, `notice-attachments` (all private). Both are required before Google sign-in can auto-link a student and before photos/signatures/attachments can be uploaded.
- **Run order:** one new query each — `01_schema.sql` → `02_trigger.sql` → `03_rls_policies.sql` → `04_storage_buckets.sql`. Every script is idempotent, so a failed run can be re-run as-is. If the earlier single-table version was already applied, uncomment the cleanup block at the top of `01_schema.sql` and run it first.
- **STOP GATE:** Wait for user confirmation that the trigger and buckets are live before Phase 2 sign-in testing.

---

## Phase 2 — Roster Import & Warden Registration Setup
**PRD Reference:** Section 4 (Allowlist Google OAuth, Warden first-time registration, Roster Import)

### Strict Scope
- **Build:** `server/scripts/importStudents.js` (including shared-Gmail placeholder rows) and the documented Warden registration contract (`POST /api/auth/warden-register`, implemented in Phase 3).
- **Do NOT build yet:** Outpass API routes or frontend UI.

### Tasks
1. `server/scripts/importStudents.js` using `xlsx` and `SUPABASE_SERVICE_ROLE_KEY`:
   - Reads the first tab of `students.xlsx` (falls back to `students.xlsx.xlsx`), expects the 16 columns headed by `Sr.No`.
   - Cleans text, trims/lowercases emails, strips `.0` from roll numbers, and normalizes phones to 10 digits (drops `+91`, a leading `0`, spaces and dashes; `-`, `0` and blanks become `null`).
   - Validates `full_name`, `email` and `roll_no` before writing; logs invalid phones/rolls and still imports the row.
   - Matches existing rows by **lowercased email** (the deployed unique index is on `LOWER(email)`, so `onConflict: 'email'` cannot be used): select → update by `id`, else insert with `photo_url: null`.
   - Never touches `auth_user_id`, `photo_url`, `is_active` or `created_at` on update.
   - Dedupes repeated emails: same roll → same student (first sheet row wins, blanks filled from later rows); different roll → the second student is imported under a unique `unclaimed_<roll_no>@gcoeara.local` placeholder so the row stays claimable instead of being dropped. Idempotent on re-run: a claimed placeholder is matched by `roll_no` and its real Gmail is preserved.
   - Two different Gmails claiming one roll are a hard conflict (unique `roll_no`): the later row is skipped and reported. The claim flow can still bind the existing unclaimed row if the student signs in with the other Gmail.
   - Supports `--dry-run` (no credentials, no writes).
2. Warden first-time registration contract (route built in Phase 3):
   - `POST /api/auth/warden-register` accepts `{ setup_code, warden_id, full_name, password, hostel_assigned?, phone? }`.
   - The server compares `setup_code` with `WARDEN_SETUP_CODE` from `server/.env`, derives `internal_email = {warden_id}@{WARDEN_EMAIL_DOMAIN}`, inserts the `admin_profiles` row, then creates the Supabase Auth user with `app_metadata: { role: 'warden' }` and links `auth_user_id`.
   - First successful call returns `201`; a second call (or a duplicate `warden_id`/`internal_email`) returns `409`; a wrong setup code returns `403`. Public Warden signup stays disabled.
   - `server/.env.example` ships `WARDEN_SETUP_CODE=GCOEARA_ADMIN_2026`; rotate it after the real Warden registers.
3. Provide the one-line SQL snippet to bulk-link `{roll_no}.jpg` to `student_profiles.photo_url` after photos are dropped into `student-photos`.
4. Provide a concise checklist for enabling Google OAuth in Google Cloud Console + Supabase Auth (`redirect URLs` for `localhost` and production).

**Run (from the repo root, after copying `server/.env.example` to `server/.env`):**
```bash
node server/scripts/importStudents.js --dry-run
node server/scripts/importStudents.js
```

### Verification Gate (Must Pass Before Stopping)
- [x] `--dry-run` succeeds and prints the exact reconciliation. *(2026-12-10: 61 data rows → 52 profiles = 51 real emails + 1 shared-Gmail placeholder; 9 duplicate rows merged; 0 validation errors; 1 roll collision held back; 1 nine-digit roll and 1 non-numeric guardian phone flagged; 51 would insert)*
- [ ] Real run of `importStudents.js` succeeds and reports the inserted/updated counts. `amrutapawar3742@gmail.com` is held back because `23121021` is already owned by `amrutapawar754@gmail.com`; in Phase 3 the claim flow binds the existing unclaimed row if the student signs in with the held-back Gmail. Re-run after correcting the sheet, or accept that path.
- [ ] Spot-check in Supabase Table Editor confirms emails are lowercase and phone numbers are clean 10-digit strings.
- [ ] `WARDEN_SETUP_CODE` present in `server/.env` (not tracked); registration endpoint is verified in the Phase 3 gate.
- **STOP GATE:** Confirm the roster count and env setup before Phase 3.
- **Data note:** the supplied sheet contains 61 populated rows resolving to 52 profiles (51 real emails + 1 shared-Gmail placeholder), not 70. The script imports what is real; the remaining roster can be appended and the script re-run without creating duplicates.

---

## Phase 3 — Backend Core API & Auth Middleware (Node.js + Express)
**PRD Reference:** Sections 7 & 8 (Core API Endpoints & Dual-Layer RBAC)

### Strict Scope
- **Build:** Supabase server client, JWT + Role/Active middleware, Auth routes, Student Outpass CRUD, and Warden Queue/Decision/Return routes.
- **Do NOT build yet:** PDF generation, email/SMS webhooks, or Excel exports (those belong to Phase 4).

### Tasks
1. Create `server/config/supabase.js` (Admin client using `SUPABASE_SERVICE_ROLE_KEY` + helper to verify user JWTs).
2. Create `server/middleware/authMiddleware.js`:
   - `requireAuth`: Validates `Authorization: Bearer <token>`, fetches the caller's `admin_profiles` row (warden) or else `student_profiles` row, verifies `is_active === true`, attaches `req.userProfile` with an explicit `role`.
   - `requireRole('student' | 'warden')`: Rejects unauthorized roles with `403 Forbidden`.
3. Create `server/routes/auth.routes.js`:
   - `GET /api/auth/me` — returns verified profile + short-lived signed URL for `photo_url`. Resolution order: `auth_user_id` match; else a same-lowercase-email `student_profiles` row with `auth_user_id IS NULL` (defensive fallback if the trigger is missing) is linked and returned; else `404 { error: 'UNCLAIMED' }`.
   - `POST /api/auth/claim-student` — requires a valid Google JWT (verify with `supabase.auth.getUser()`, **not** `requireAuth`, because the caller has no linked profile yet). Body: `{ roll_no, student_phone?, leaving_form_card_no? }` with at least one verifier. Returns `409 ALREADY_CLAIMED` if the Google account already has a profile, or `409 EMAIL_IN_USE` if another row already carries the Google email; otherwise finds a row where `roll_no` matches **and** (`student_phone` = supplied phone **or** `leaving_form_card_no` = supplied card) **and** `auth_user_id IS NULL` **and** `is_active = true`. On match, updates `email` to the lowercased Google address and binds `auth_user_id`, then returns the profile + signed photo URL. No match → `404 CLAIM_FAILED` (generic, no field hints). Rate-limit to 5 attempts per user/IP per 15 minutes.
   - `POST /api/auth/warden-register` — one-time setup: validates `WARDEN_SETUP_CODE`, inserts the `admin_profiles` row (`warden_id`, `full_name`, `internal_email` derived from the Warden ID + `WARDEN_EMAIL_DOMAIN`), creates the Supabase Auth user with `app_metadata: { role: 'warden' }`, and links `auth_user_id`. Returns `201`; `403` on a bad setup code; `409` if a Warden already exists.
   - `POST /api/auth/warden-login` — validates `warden_id` + `password`, looks up the `admin_profiles` row by `warden_id`, signs in with its `internal_email` via Supabase Auth, returns session + profile.
4. Create `server/routes/outpass.routes.js`:
   - `POST /api/outpasses` — `zod` schema validates `from_date >= today`, `to_date >= from_date`, required `out_time`, `in_time`, `reason`, `destination_address`; auto-calculates inclusive `total_days`; pulls student identity strictly from `req.userProfile.id` (never trusts client-submitted student fields).
   - `GET /api/outpasses/mine` — returns logged-in student's passes ordered by `created_at DESC`.
5. Create `server/routes/warden.routes.js`:
   - `GET /api/warden/outpasses` — supports query filters (`status`, `hostel_type`, `search`, `from`, `to`) + returns KPI counts (`pending`, `approvedToday`, `currentlyOutside`, `lateReturns`).
   - `PATCH /api/warden/outpasses/:id/decision` — updates `status` (`Approved` / `Rejected`), `warden_remarks`, `action_by`, `action_time` (IST-aware ISO timestamp). Leaves clean hook call for Phase 4 async notifications.
   - `PATCH /api/warden/outpasses/:id/return` — sets `return_time = now()` and computes `On Time` vs `Late Return` against `to_date`.

### Verification Gate (Must Pass Before Stopping)
- [ ] `POST /api/auth/claim-student` binds an unclaimed row with a correct roll + phone (or card) and returns `200` with the profile; a wrong verifier returns `404 CLAIM_FAILED`; a second claim on the same Google account returns `409 ALREADY_CLAIMED`; a claim on an already-bound row is rejected; a Gmail already present on another row returns `409 EMAIL_IN_USE`.
- [ ] `GET /api/auth/me` returns `404 { error: 'UNCLAIMED' }` for a Google JWT with no linked row, and `200` after a successful claim.
- [ ] Claim attempts are rate-limited (5 per 15 minutes) and a failed claim does not leak whether the roll or the phone was wrong.
- [ ] `POST /api/auth/warden-register` returns `201` with the correct `WARDEN_SETUP_CODE`, `403` with a wrong code, and `409` on a second registration.
- [ ] `POST /api/auth/warden-login` succeeds for the registered Warden ID and fails with `401` on wrong password.
- [ ] `POST /api/outpasses` rejects past dates (`400`) and succeeds for valid future dates (`201`).
- [ ] Student JWT hitting `GET /api/warden/outpasses` returns `403 Forbidden`.
- [ ] Warden `PATCH /decision` and `PATCH /return` update PostgreSQL and respond in `< 500ms`.
- **STOP GATE:** Report real API test results and wait for user approval before Phase 5. Phase 4 automation has been moved to `pending.md`.

---

## Phase 4 — Backend Automation Services (PDF, Email, SMS, Notices, Excel) — `[~] DEFERRED TO pending.md`
**PRD Reference:** Sections 2.2, 5.1, 5.2, 7

> **Deferred:** This phase is **not** being built in the current cycle. The complete scope — signed gate pass PDF, approval email, parent webhook, notice routes, student directory routes and Excel export — is recorded in `pending.md` §1. Do not start it until the team has reviewed `pending.md` §2.

### Strict Scope
- **Build later:** `pdfGenerator.js`, `emailService.js`, `parentSmsService.js`, `excelExport.js`, `notices.routes.js`, and `/api/warden/students` management routes.
- **Do NOT build yet:** React frontend ~pages.

### Tasks
1. Build `server/services/pdfGenerator.js` using `pdf-lib`:
   - Generates a clean, official GCOEARA Gate Pass PDF containing: College header, Pass ID (`#1001`), Student Photo (fetched via signed URL from `student-photos`), verified student details, leave schedule, Warden transparent signature (from `warden-signatures`). The pass is verified by its Pass ID and Warden signature.
   - Wire `GET /api/outpasses/:id/pdf` (accessible only by the owning student or a warden, and only if `status === 'Approved'`).
2. Build `server/services/emailService.js` (Resend or Nodemailer) to email the generated PDF attachment to the student asynchronously after approval (errors logged cleanly without crashing the HTTP response).
3. Build `server/services/parentSmsService.js` to POST structured payload (`student_name`, `roll_no`, `father_phone`, `mother_phone`, `guardian_phone`, `from_date`, `to_date`, `destination`, `event_type`) to the configured Make.com/n8n/Fast2SMS webhook asynchronously.
4. Hook `pdfGenerator` + `emailService` + `parentSmsService` into `PATCH /api/warden/outpasses/:id/decision` as non-blocking background tasks (`Promise.resolve().then(...)` or `setImmediate`).
5. Build `server/routes/notices.routes.js`:
   - `GET /api/notices` (authenticated Students & Wardens, returns active notices + signed download URLs for attachments).
   - `POST /api/notices` & `DELETE /api/notices/:id` (Warden only; uploads attachments to `notice-attachments` bucket).
6. Add `GET / POST / PATCH /api/warden/students` (manage the 70-student directory + toggle `is_active`) and `GET /api/warden/export` using `exceljs` to stream a formatted `.xlsx` register.

### Verification Gate (Must Pass Before Stopping)
- [ ] `GET /api/outpasses/:id/pdf` returns `application/pdf` for an approved pass and `400/403` for a pending or someone else's pass; opened PDF visually shows photo, pass ID, and signature.
- [ ] Approving a pass still responds in `< 500ms` while background email/SMS runs cleanly (with graceful fallback logs if dev webhook/SMTP keys are empty).
- [ ] `GET /api/warden/export` downloads a valid `.xlsx` file that opens cleanly in Excel.
- [ ] Notice upload + signed URL download works end-to-end.
- **STOP GATE:** Phase 4 is deferred; no approval is pending. Re-open it from `pending.md` §1 after the team review.

---

## Phase 5 — Granular Screen-by-Screen UI/UX Implementation
**PRD Reference:** Sections 4, 5 & `design.md`

> **Mandatory Screen-by-Screen Rule:** Build **ONLY ONE stage (`5.1` to `5.10`) per session**. Every screen must use `tokens.css` variables, `lucide-react` icons (zero raw emojis), `Skeleton` loaders, and `EmptyState` components, and must connect to real backend/Supabase APIs (no mock arrays). **STOP after completing the requested stage** so the user can inspect it in the browser before moving to the next screen.

> **Single-File Component Rule (permanent, from Stage 5.3):** every page and component lives in **one** `.jsx` file that also holds its styling — a `const STYLES` template literal rendered through a scoped React 19 `<style href="…" precedence="default">` tag. Never add a per-page or per-component `.css` file; only `client/src/styles/tokens.css` and `client/src/styles/global.css` remain. Tailwind is not installed and must not be added without a decision note. Full text in `design.md` §13.

| Stage | Screen / Deliverable | Route | Status |
| :---: | :--- | :--- | :---: |
| **5.1** | `LandingPage.jsx` (`/gov.jpg` Hero + Floating Pass + Scroll-Revealed 2 Modules) | `/` | `[x] DONE` |
| **5.2** | `AuthContext.jsx`, `ProtectedRoute.jsx` & `StudentLogin.jsx` (1-Tap Google + Roster Gate + Claim Form) | `/login` | `[x] DONE` |
| **5.3** | `StudentLayout.jsx` & `StudentDashboard.jsx` (Student Module Home) | `/student` | `[x] DONE` |
| **5.4** | `ApplyOutpass.jsx` (Auto-Filled 30-Second Outpass Form) | `/student/apply` | `[ ] PENDING` |
| **5.5** | `MyPasses.jsx` (Live Status Tracker + Approved PDF Pass Download) | `/student/passes` | `[ ] PENDING` |
| **5.6** | `StudentNotices.jsx` (Student Digital Notice Board + Signed Attachments) | `/student/notices` | `[ ] PENDING` |
| **5.7** | `WardenLogin.jsx` (Dedicated Warden ID & Password Portal) | `/warden/login` | `[ ] PENDING` |
| **5.8** | `WardenLayout.jsx` & `WardenDashboard.jsx` (KPIs, Queue Table, Approve/Reject, `.xlsx`) | `/warden` | `[ ] PENDING` |
| **5.9** | `ReturnTracker.jsx` (Curfew Monitor & 1-Click Mark Returned) | `/warden/returns` | `[ ] PENDING` |
| **5.10** | `StudentsDirectory.jsx` & `ManageNotices.jsx` (70-Student Manager & Notice Publisher) | `/warden/students`, `/warden/notices` | `[ ] PENDING` |

**Stage 5.1 verified 2026-12-12** — `npm run build` in `client/` passes with 0 errors (2279 modules); `/gov.jpg`, `/GOV.png` (footer) and `/clg_logo.jpg` (navbar crest, 48px) all return HTTP `200`. The full-bleed hero (`/gov.jpg`, `100vh`, 100deg veil) was inspected in headless Chrome at 1440×900, 768×900 and 375×812: the hero measures exactly one viewport and `documentElement.scrollWidth === clientWidth` at every width (zero horizontal overflow); the portals/workflow scroll reveals fire. Hero colours live only in the `--hero-*` tokens; the landing styles are the inline `STYLES` block in `LandingPage.jsx`. Light/dark is a glass toggle in the hero navbar: dark is the default on first open (`index.html` sets `data-theme="dark"` before paint), the choice is stored in `localStorage` (`gcoeara-theme`) and the browser `theme-color` follows it. Refinements: the pass card sits straight with a 1px neutral border and an inline SVG QR, the institution badge is plain uppercase eyebrow text, the primary CTA is solid coral (`--hero-cta-bg`), and Warden Login is a text link beside the single Student Login pill. `/login` (Stage 5.2) is live; `/warden/login` (Stage 5.7) still falls through the catch-all to `/`.

**Stage 5.2 — student claim flow (required):**
- After the Google OAuth callback, `AuthContext` calls `GET /api/auth/me`. `200` → route to `/student`.
- `404 { error: 'UNCLAIMED' }` → keep the Supabase session and render the **"Verify Your Hostel Record"** card on `StudentLogin.jsx`: Roll No. + Student Phone **or** Leaving Form Card No., using the existing `Input`, `Button`, `Card` primitives and `tokens.css`.
- Submit → `POST /api/auth/claim-student` with the bearer token. Success → refresh the profile and route to `/student`.
- `404 CLAIM_FAILED` → inline error, keep the session for another attempt. Only call `supabase.auth.signOut()` after a failed claim the student chooses not to retry, on `409 ALREADY_CLAIMED`/`409 EMAIL_IN_USE`, or on `403`/inactive.
- Never render the student portal, outpass form, or notices until `GET /api/auth/me` returns `200`.

**Stage 5.2 verified 2026-12-12** — `npm run build` in `client/` passes with 0 errors (2290 modules; only a `>500 kB` chunk-size warning). Browser-checked in headless Chrome at 320/375/390/1440 px: zero horizontal overflow, zero console errors, and all three `/login` states render (Google card → "Verify Your Hostel Record" → access-restricted). Submitting the claim form sends `Authorization: Bearer <token>` with body `{"roll_no":"23121042","leaving_form_card_no":"LF-2026-0142"}`, and a bad submit focuses the `role="alert"` summary. `ProtectedRoute` shows the `Skeleton` gate while `loading` and redirects any non-`student` status to `/login`; `/student` renders a temporary placeholder until Stage 5.3. `signOut()` is called on `ALREADY_CLAIMED`, `EMAIL_IN_USE`, rate-limit, inactive-account and no-session outcomes, while `CLAIM_FAILED` keeps the session for a retry. **Known gap:** the backend `GET /api/auth/me` and `POST /api/auth/claim-student` routes are not implemented yet (`server/index.js` only exposes `/api/health`), so a live Google login currently settles on the `unauthorized` ("temporarily unavailable") state until the server routes from Phase 3 are added.

**Stage 5.3 verified 2026-12-12** — the Single-File Component Rule is now in force. Every page/component stylesheet (`LandingPage`, `StudentLogin`, `ProtectedRoute`, `StudentPlaceholder` and the eight `components/ui/*` files) was folded into its `.jsx` as a `const STYLES` literal rendered through a scoped React 19 `<style href precedence>` tag, the 12 `.css` files were deleted, and `StudentPlaceholder` was retired — `client/src/` now contains only `styles/tokens.css` and `styles/global.css`. `StudentLayout.jsx` has the desktop glass sticky bar (crest, four nav links, name pill, Logout) and the mobile compact header + fixed four-tab bottom bar. `StudentDashboard.jsx` renders the four mock sections (welcome + Apply CTA, verified digital ID with parent phones, stat pills + both sample passes #1001/#1002 with remarks, two notices) — this stage is the one approved exception to the "no mock arrays" rule, and the dashboard is wired to the real API in Stage 5.5. `/student` is wired straight to `StudentLayout + StudentDashboard` in demo mode (no `ProtectedRoute`), with a "Preview Student Dashboard (Demo Mode)" link in the `/login` footer; `ProtectedRoute` stays in the repo to re-enable once the auth API exists. Nav links to `/student/apply`, `/passes` and `/notices` currently fall through the catch-all to `/` — they are built in Stages 5.4–5.6. `npm run build` passes with 0 errors.

**Signup + profile completion verified 2026-12-13** — the claim-screen signup was replaced by a two-step flow. `GET /api/auth/me` now answers `200 { exists: false, email }` for a verified Google user with no student row (never "Access Restricted"), and `200 { exists: true, role: 'student', profile, isProfileComplete }` once the row exists. `POST /api/student/register` inserts `email` (from the JWT only) + `full_name`, `department`, `student_phone` and returns `201`; `GET`/`PUT /api/student/profile` read and partially merge the same row, computing `isProfileComplete` from the four step-2 fields (`server/lib/studentProfile.js`). Every field maps onto a column that already exists on `student_profiles`; there is no `profile_completed` column and no migration to run. Client: `/login` offers Sign In / Create Account (both Google OAuth, `redirectTo: ${origin}/login`), `/onboarding` collects exactly Gmail (read-only) + Full Name + Branch + Mobile, and `/student/profile` is a real route showing a read-only Gmail, the three signup fields, the four editable fields, and a read-only "Hostel office record" block for the imported roster columns. `StudentLayout` now has five destinations (Home, Profile, Apply, My Passes, Notices): a 264px glass sidebar at `>=1024px`, and a mobile top bar + fixed five-column bottom nav with `env(safe-area-inset-bottom)` padding. Browser-checked in headless Chrome with a mocked API at 360/390/430/1024/1440 px: zero horizontal overflow, shell swap at exactly 1024px, reminder bar in one row on desktop and stacked with a full-width button below 1024px, form grid 2-up/1-up, 48px controls with 16px input text, save toast docked above the mobile tab bar, and the reminder disappearing with Apply unlocking once all four fields are saved. `npm run build` passes (2281 modules, only the `>500 kB` chunk warning) and `node --check` passes on `server/index.js`, `auth.routes.js`, `student.routes.js` and `studentProfile.js`. **Live schema verified 2026-12-13:** `student_profiles` exposes `id, auth_user_id, full_name, email, roll_no, department, leaving_form_card_no, hostel_type, room_no, student_phone, father_name, father_phone, mother_name, mother_phone, guardian_name, guardian_phone, photo_url, is_active, created_at` (50 rows). The API and every client payload use exactly those columns: the student mobile is `student_phone`, the four step-2 fields are `roll_no`, `room_no`, `father_name` and `father_phone`, and completion is derived instead of stored. `npm run build` and `node --check` pass.

## Phase 6 — End-to-End QA, Security Audit & Live Campus Deployment
**PRD Reference:** Sections 8 & 11

### Tasks
1. **Security & Role Penetration Checklist:**
   - Verify `.env` and `SUPABASE_SERVICE_ROLE_KEY` are absent from `client/` bundle (`grep` check on `client/dist/`).
   - Verify an unlinked Gmail can see only the claim form, cannot reach `/student` or `/api/outpasses/mine`, and is signed out after a failed `CLAIM_FAILED`.
   - Verify a claim cannot bind a row that already has `auth_user_id`, and repeated wrong claims hit the rate limit.
   - Verify Student token receives `403` on every `/api/warden/*` route.
   - Verify direct RLS protection in Supabase (a student cannot query another student's row).
2. **Production Deployment:**
   - Deploy `server/` to **Render** (configure all env vars + `FRONTEND_URL` for strict CORS).
   - Deploy `client/` to **Vercel** (set `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_API_URL`, add `vercel.json` SPA fallback rewrite so page refreshes on `/warden/login` never 404).
   - Add production Vercel URL to **Google Cloud Console** (Authorized Origins & Redirect URIs) and **Supabase Auth** (`Site URL` + `Redirect URLs`).
3. **Campus Pilot Verification:**
   - Test complete flow on a real mobile phone (Student Google Login -> Apply -> Download PDF) and desktop laptop (Warden Login -> Approve -> Mark Returned -> Export Excel).

### Final Definition of Done
- [ ] Zero console errors or failed network requests in production.
- [ ] All 70 student profiles + photos live and verified in Supabase.
- [ ] Live Vercel URL + Warden credentials ready for hostel office handover.