# Product Requirements Document (PRD)
## Student Hostel Leaving Management System (v2.0 — Production Release)

| Metadata | Details |
| :--- | :--- |
| **Product Name** | Student Hostel Leaving Management System (Hostel Leave Portal) |
| **Institution** | Government College of Engineering & Research, Avasari (Khurd) — Affiliated to SPPU |
| **Document Version** | 2.0 (Live Campus Deployment — 70-Student Cohort) |
| **Target Cohort** | 70 Pre-Registered Hostel Students (Imported from Official College Sheet) |
| **Core Modules** | 2 Modules: **Student Portal** & **Warden Administration Portal** |
| **Primary Tech Stack** | React (`.jsx`) + Vite, CSS3, Node.js + Express.js, Supabase (PostgreSQL, Auth, Storage) |
| **Authentication** | **Students:** 1-Tap Google OAuth (Roster Allowlist) \| **Warden:** Warden ID & Password |
| **Design Spec File** | `design.md` *(UI/UX Design System & Screen Specifications)* |
| **Execution Plan File** | `process.md` *(Phase-Wise Engineering & Deployment Protocol)* |
| **Deployment Target** | Live Web Application (Mobile-First for Students, Desktop-First for Wardens) |

---

## 1. Product Overview

### 1.1 Background & Problem Statement
Traditional hostel leave management relies on handwritten paper registers, manual warden sign-offs, and unverified phone calls. This creates delays for students applying for leave, leaves wardens without real-time visibility into who is currently outside the hostel, and gives parents no automated confirmation when leave is approved or when a student returns.

An initial local prototype validated the core workflow using Flask, SQLite, and local Excel files. For real campus deployment across 70 hostel students, the system is upgraded to a **cloud-native, persistent web application** that eliminates data loss on server restarts, removes manual student data entry, simplifies login, and enforces strict role-based security.

### 1.2 Product Vision
A fast, paperless, reliable web portal for college hostels (**Matoshree A/B, Sahyadri Blocks 1 & 2**) connecting **70 pre-registered resident students** and **Hostel Wardens** in real time. Because all 70 student records are pre-loaded from the official college sheet, students sign in with one tap via Google, submit a leave request in under 30 seconds without re-typing personal info, and receive an official signed PDF gate pass upon Warden approval—while parents receive automated alerts.

### 1.3 Scope Boundaries
* **In Scope (v2.0):**
  * Pre-loaded 70-student roster import (`.xlsx` / `.csv` script) and bulk photo linking.
  * **Student Portal:** 1-tap Google OAuth login (locked to the 70-student allowlist), auto-filled Outpass Application Form, Live Status Tracker, Approved PDF Gate Pass download (with Warden signature), Digital Notice Board, and Leave History.
  * **Warden Administration Portal:** Dedicated Warden ID & Password login, Live Approval Queue with search/filters, One-Click Approve/Reject (with remarks), Return & Curfew Tracker (`On Time` / `Late Return`), Student Directory Manager (`is_active` toggle & editing), Notice Board Publisher with attachments, and Excel (`.xlsx`) Report Exports.
  * Automated Approved PDF email dispatch and Parent SMS/Webhook alerts.
* **Out of Scope (Deferred to Future Phase):**
  * Custom Email OTP authentication (replaced by Google OAuth to eliminate SMTP delays, spam issues, and login friction).
  * Standalone Security Guard portal and live webcam face-recognition/biometric kiosk (deferred to keep v2.0 lightweight and 100% compatible with free/low-cost cloud hosting).

---

## 2. Tech Stack & Supporting Libraries

### 2.1 Core Stack
| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Frontend UI** | **React.js (`.jsx`) + Vite** | Fast, component-driven web interface for Student and Warden portals. |
| **Styling** | **CSS3** *(Tokenized via `tokens.css`)* | Clean, responsive styling governed strictly by `design.md`. |
| **Backend API** | **Node.js + Express.js** | Business logic, input validation, PDF generation, email/SMS triggers, and Excel report generation. |
| **Database** | **Supabase (PostgreSQL)** | Persistent cloud relational database replacing SQLite and local Excel sheets. |
| **Auth & Storage** | **Supabase Auth & Storage** | Google OAuth for Students, ID/Password Auth for Wardens, and private cloud buckets for photos, signatures, and attachments. |

### 2.2 Supporting Libraries & Cloud Services
* **PDF Gate Pass Generation:** `pdf-lib` — Generates the official branded PDF Gate Pass with student photo, Warden transparent signature, and pass ID.
* **Email Delivery:** `Resend` or `Nodemailer` (Gmail SMTP) — Used strictly for sending approved PDF Gate Passes to students (and optional new-request alerts to the Warden).
* **Parent Notifications:** `Make.com` / `n8n` Webhook or `Fast2SMS` — Automatically alerts parents via SMS/WhatsApp when leave is approved or when a student returns.
* **Excel Import & Export:** `xlsx` (one-time 70-student roster import script) and `exceljs` (on-demand date-filtered Warden log exports).
* **Validation & Security:** `zod` (strict request validation), `helmet`, `cors`, and `dotenv`.
* **Hosting:**
  * **Frontend:** Vercel or Netlify (free HTTPS + automatic GitHub deploys).
  * **Backend:** Render or Railway (Node.js Express server).
  * **Database & Files:** Supabase (persistent cloud storage—zero resets if backend sleeps).

---

## 3. System Architecture

The application follows a **3-Tier Client–Server–Database Architecture**. Sensitive operations, PDF generation, and external webhooks run strictly on the Node.js backend, while database access is double-protected by Express JWT middleware and Supabase Row-Level Security (RLS).

```text
+-----------------------------------------------------------------------------+
|                       CLIENT LAYER (React .jsx + CSS)                       |
|                                                                             |
|  +----------------------------------+  +---------------------------------+  |
|  |   STUDENT PORTAL (Mobile-First)  |  |  WARDEN PORTAL (Desktop-First)  |  |
|  |  • 1-Tap Google OAuth Login      |  |  • Warden ID & Password Login   |  |
|  |  • Auto-Filled Outpass Form      |  |  • Live Approval Queue & Search |  |
|  |  • Live Status & PDF Pass        |  |  • Return & Curfew Tracker      |  |
|  |  • Digital Notice Board          |  |  • 70-Student Directory & Logs  |  |
|  +-----------------+----------------+  +----------------+----------------+  |
+--------------------|------------------------------------|-------------------+
                     |   Supabase Auth & HTTPS REST API   |
                     |          (JWT Bearer Token)        |
                     v                                    v
+-----------------------------------------------------------------------------+
|                    BACKEND LAYER (Node.js + Express.js)                     |
|                                                                             |
|  • Auth & Role Middleware (Verifies Supabase JWT: 'student' vs 'warden')    |
|  • Validation Layer (Zod: blocks past dates, validates ranges & fields)     |
|  • PDF Gate Pass Engine (pdf-lib: Photo + Warden Signature + Pass ID)       |
|  • Async Notification Service (PDF Email + Parent SMS Webhook Dispatch)     |
|  • Excel Export Service (PostgreSQL -> Formatted .xlsx Download)            |
+--------------------+------------------------------------+-------------------+
                     |                                    |
        SQL & Signed | Storage URLs                       | Async HTTP / SMTP
                     v                                    v
+-----------------------------------------+  +--------------------------------+
|        DATA LAYER (Supabase)            |  |      EXTERNAL SERVICES         |
|                                         |  |                                |
|  • PostgreSQL Tables                    |  |  • Google OAuth 2.0            |
|    - student_profiles / admin_profiles  |  |    (Student 1-Tap Identity)    |
|    - outpass_requests                   |  |  • Resend / Gmail SMTP         |
|    - notices                            |  |    (Approved PDF Delivery)     |
|  • Auto-Link Trigger (Auth -> Profiles) |  |  • Make.com / n8n / Fast2SMS   |
|  • Private Storage Buckets              |  |    (Automated Parent Alerts)   |
|    - student-photos/                    |  |                                |
|    - warden-signatures/                 |  |                                |
|    - notice-attachments/                |  |                                |
+-----------------------------------------+  +--------------------------------+
```

### End-to-End Operational Flow
1. **One-Time Roster Onboarding:** Admin cleans and imports the official 70-student sheet (`students.xlsx`) into the `student_profiles` table and links all 70 student photos in the private `student-photos` bucket.
2. **Student Login + Self-Service Claim:** Student clicks **"Continue with Google"**. A PostgreSQL trigger binds `auth_user_id` when the Gmail matches a roster row. If it does not — a shared Gmail, a changed Gmail, or a row imported under an `unclaimed_<roll_no>@gcoeara.local` placeholder — the portal keeps the session and shows **"Verify Your Hostel Record"** (Roll No. + Student Phone or Leaving Form Card No.). A successful match writes the Google email onto the unclaimed row and binds `auth_user_id`; a failed verification keeps the form open for a retry and signs the student out only when they cancel or exhaust attempts.
3. **Zero-Friction Application:** The Student Portal displays their verified profile (Name, Roll No., Department, Leaving Form Card No., Hostel Type, Room No., Student & Parent Phones) as read-only. The student enters only leave dates, exit/return times, reason, destination address, and accepts the undertaking.
4. **Warden Review & Background Automation:** After completing the one-time Warden registration (Setup Code → Warden ID + Password), the Warden signs in at `/warden/login` with their **Warden ID + Password**, reviews the request, and clicks **Approve** (or **Reject** with a remark). On approval, Node.js updates the status immediately (`< 500ms` UI response) and runs a background job to generate the signed PDF pass, email it to the student, and trigger the parent alert webhook.
5. **Return Tracking:** When the student returns, the Warden marks them **Returned**. The backend automatically compares the timestamp against `to_date` and tags the record **On Time** or **Late Return**.

---

## 4. Authentication & Roster Onboarding Strategy

### 4.1 Student Authentication — Google OAuth, Allowlist & Self-Service Claim
* **Flow:** Single **"Continue with Google"** button using `supabase.auth.signInWithOAuth({ provider: 'google' })`.
* **Security Gate:** Only emails linked to `student_profiles` with `is_active = true` are granted access. Random Gmail accounts cannot register or view any data, and no student can ever read `admin_profiles`.
* **Self-Service Claim:** If the signed-in Google email is not linked to a row, the portal does not immediately reject the student. It shows a **"Verify Your Hostel Record"** form (Roll No. + Student Phone **or** Leaving Form Card No.) and calls `POST /api/auth/claim-student`. A successful match updates that row's `email` to the Google address, binds `auth_user_id`, and returns the profile. This covers shared family Gmails, changed Gmails, and roster rows imported under `unclaimed_<roll_no>@gcoeara.local`.
* **Claim Guarantees:** Only rows with `auth_user_id IS NULL` and `is_active = true` are claimable. A roll already bound to another account cannot be re-claimed, and a Google email that already exists on another roster row returns `409 EMAIL_IN_USE` instead of overwriting it. Failed verification returns a generic `CLAIM_FAILED` (no hint about which field was wrong), is rate-limited, and the UI signs the student out after they cancel or exhaust their retries.
* **Trigger fallback:** `GET /api/auth/me` also links a same-email `student_profiles` row when `auth_user_id IS NULL`, so a missing or delayed database trigger cannot lock out a valid student.
* **Session Persistence:** Enabled (`persistSession: true`) so students remain logged in on their phones across visits until they explicitly sign out.

### 4.2 Warden Authentication — First-Time Registration & Warden ID Login
* **First-time registration (once):** The real Warden opens the one-time setup screen and submits a **Setup Code**, **Warden ID** (e.g., `WARDEN_01`), **Full Name**, and **Password** to `POST /api/auth/warden-register`. The server compares the setup code with `WARDEN_SETUP_CODE` in `server/.env`, derives the internal Supabase Auth email (`{warden_id}@{WARDEN_EMAIL_DOMAIN}`), inserts the `admin_profiles` row, and creates the Auth user with `app_metadata: { role: 'warden' }`.
* **Registration lock:** The endpoint returns `409` once a Warden account exists (duplicate `warden_id` or internal email), and `403` for a wrong setup code. Public Warden signup remains permanently disabled; rotate `WARDEN_SETUP_CODE` after the real Warden has registered.
* **Login:** Dedicated `/warden/login` screen with **Warden ID** and **Password**. The backend maps the Warden ID to its `internal_email` and authenticates via `supabase.auth.signInWithPassword()`.
* **Role Lock:** Warden access requires an active row in `admin_profiles` (checked by `public.is_warden()`); there is no `role` column in that table. The Auth user also carries `role: 'warden'` in server-protected `app_metadata`.

### 4.3 Pre-Loading the Student Sheet
* **Zero Manual Entry:** The official roster sheet is normalized (lowercase trimmed emails, plain-text roll numbers, leaving card numbers, and 10-digit mobile numbers) and imported once via `server/scripts/importStudents.js`.
* **Idempotent by email:** Existing rows are matched on lowercased `email` (the deployed unique index is on `lower(email)`), so re-running the script updates rather than duplicates. A claimed placeholder is matched by `roll_no` on re-runs, so its real Google email is preserved.
* **Shared Gmails:** Two rows with the same Gmail but the same roll are merged. When the roll differs, the second student is kept under a unique placeholder (`unclaimed_<roll_no>@gcoeara.local`) instead of being dropped; the real student claims that row on first sign-in.
* **Duplicate rolls:** Two different Gmails claiming one roll are still a hard conflict because `roll_no` is unique. Only the first is imported; if the student actually signs in with the other Gmail, the claim flow binds the existing unclaimed row by roll + phone/card.
* **Bulk Photos:** Student photos are stored in the private `student-photos` bucket and referenced via `student_profiles.photo_url`. The importer leaves `photo_url` null and never overwrites it, because the sheet contains Google Drive share links rather than storage object keys.

---

## 5. Module Breakdown: Features & Real-World Uses

### 5.1 Module 1: Student Portal
Designed mobile-first so resident students can request passes, download PDFs, and check notices effortlessly from their smartphones.

| # | Feature | Description | Practical Use Case |
| :-: | :--- | :--- | :--- |
| **1** | **1-Tap Google Login (Roster-Locked + Claim)** | Instant Google Sign-In matched automatically against the 70-student hostel roster. If the Gmail is shared or has changed, a short verification form (Roll No. + Student Phone or Leaving Card No.) claims the unclaimed roster row. Unverified accounts are blocked. | Eliminates forgotten passwords, OTP delays, and unauthorized logins without a manual phone call for every changed Gmail. |
| **2** | **Auto-Filled Outpass Form** | Displays verified Name, Roll No., Dept, Card No., Hostel/Room No., and Student/Parent Phone as read-only. Student fills only: From/To Dates (auto-calculates days, blocks past dates), Out/In Time, Reason (with Quick-Fill chips), Destination Address, and Undertaking checkbox. | Cuts application time to under 30 seconds and prevents students from typing fake parent phone numbers. |
| **3** | **Live Status Tracker** | Shows all submitted passes with color-coded status pills (`Pending`, `Approved`, `Rejected`), timestamps, and Warden remarks. | Stops students from queuing outside the Warden's office just to check approval status. |
| **4** | **Official PDF Gate Pass (Signed)** | Delivered to the student's Gmail upon approval and downloadable anytime inside the portal. Contains student photo, Pass ID, Card No., leave schedule, and the Warden's digital signature. | Provides official digital clearance at the campus gate. |
| **5** | **Digital Notice Board** | Clean feed of official hostel circulars with category tags, `Normal`/`Urgent` priority badges, and signed-URL attachment downloads. | Ensures all 70 students receive curfew, holiday, and fee circulars immediately. |
| **6** | **Personal Leave History** | Chronological archive of past leaves, approvals, and `On Time` / `Late Return` logs. | Keeps transparent records for student attendance and reference. |

---

### 5.2 Module 2: Warden Administration Portal
Designed desktop/tablet-first with clear tables, filters, and single-click controls so the Warden can manage all 70 students from one screen.

| # | Feature | Description | Practical Use Case |
| :-: | :--- | :--- | :--- |
| **1** | **Warden ID & Password Login** | Isolated `/warden/login` route protected by JWT verification and database RLS policies. | Keeps student contact details, approval controls, and exports strictly restricted to hostel staff. |
| **2** | **Dashboard Overview (KPI Strip)** | Top summary cards showing **Pending Requests**, **Approved Today**, **Currently Outside Hostel**, and **Late Returns**. | Gives the Warden an instant real-time headcount the moment they open the dashboard. |
| **3** | **Outpass Approval Queue & Filters** | Table of requests showing student photo, roll no., card no., room, dates, reason, and parent/guardian phones. Supports instant search (Name / Roll No. / Pass ID) and filters by Status, Hostel Type, or Date. | Allows reviewing an entire weekend's leave requests in a few minutes. |
| **4** | **One-Click Approve / Reject** | Approving stamps the IST timestamp, generates the PDF pass, emails the student, and triggers the parent alert automatically. Rejecting opens a modal for a short remark (e.g., *"Attach medical proof"*). | Automates all pass generation, signing, and parent notifications. |
| **5** | **Return & Curfew Tracker** | Tracks approved students currently outside campus. Clicking **Mark Returned** logs the exact return timestamp and auto-flags `On Time` or `Late Return`. | Immediately identifies overdue students for follow-up with parents. |
| **6** | **70-Student Directory Manager** | Searchable table of all 70 resident students. Warden can view family/guardian contacts, edit room/phone numbers, add a new admission, bulk-import CSV/Excel updates, or toggle `is_active` off when a student vacates. | Keeps the roster accurate across semesters without touching code or raw database tables. |
| **7** | **Notice Board Publisher** | Form to create, edit, or delete notices with title, category, audience, priority, expiry date, and attachment upload (`.pdf`, `.jpg`, `.png`, `.docx`). | Replaces manual paper circulars across hostel blocks. |
| **8** | **Excel Log Exports (`.xlsx`)** | Downloads clean, formatted Excel registers filtered by date range, hostel type, or approval status. | Produces audit-ready reports for college administration and monthly inspections. |

---

## 6. Database Schema (Supabase PostgreSQL)

### 6.1 Tables

#### 1. `student_profiles` (Pre-Loaded 70 Students)
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key (`gen_random_uuid()`) |
| `auth_user_id` | `UUID` | Unique, Nullable — auto-linked to `auth.users(id)` on first Google login |
| `full_name` | `TEXT` | Not Null (`Student Name` in sheet) |
| `email` | `TEXT` | Unique, Not Null (`Student Email Address`, lowercase — matched against Google OAuth; may be `unclaimed_<roll_no>@gcoeara.local` until claimed) |
| `roll_no` | `TEXT` | Unique, Nullable (`Roll Number` in sheet) |
| `department` | `TEXT` | `Department` in sheet |
| `leaving_form_card_no` | `TEXT` | `Leaving Form Card No` in sheet |
| `hostel_type` | `TEXT` | `Hostel Type` in sheet (e.g., Matoshree A/B, Sahyadri Block 1/2) |
| `room_no` | `TEXT` | `Room Number` in sheet |
| `student_phone` | `TEXT` | `Student Phone Number` (10-digit string) |
| `father_name` | `TEXT` | `Father Name` in sheet |
| `father_phone` | `TEXT` | `Father Phone Number` (Primary SMS alert contact #1) |
| `mother_name` | `TEXT` | `Mother Name` in sheet |
| `mother_phone` | `TEXT` | `Mother Phone Number` (Primary SMS alert contact #2) |
| `guardian_name` | `TEXT` | `Guardian Name` in sheet |
| `guardian_phone` | `TEXT` | `Guardian Phone Number` in sheet |
| `photo_url` | `TEXT` | Storage path in `student-photos` bucket (`Enter Your Pass Port Size Photo`) |
| `is_active` | `BOOLEAN` | Default `true` (set `false` to revoke portal access while preserving logs) |
| `created_at` | `TIMESTAMPTZ` | Default `now()` |

> A student's role is implied by the table: a row in `student_profiles` **is** a student. There is no `role` column.

> A row with `auth_user_id = NULL` and `is_active = true` is **claimable**. The claim endpoint matches it by `roll_no` plus `student_phone` or `leaving_form_card_no`, then writes the student's real Google email and `auth_user_id` in one update.

#### 2. `admin_profiles` (Wardens / Hostel Administration)
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key (`gen_random_uuid()`) |
| `auth_user_id` | `UUID` | Unique, Nullable — linked to `auth.users(id)` by matching `internal_email` |
| `warden_id` | `TEXT` | Unique, Not Null — public login handle (e.g., `WARDEN_01`) |
| `full_name` | `TEXT` | Not Null (e.g., `Hostel Warden`) |
| `internal_email` | `TEXT` | Unique, Not Null, lowercase (e.g., `warden_01@hostel.gcoeara.internal`) — never shown in the UI |
| `hostel_assigned` | `TEXT` | Nullable — hostel block(s) this Warden administers |
| `phone` | `TEXT` | Nullable — Warden contact number |
| `is_active` | `BOOLEAN` | Default `true` (set `false` to revoke administration access) |
| `created_at` | `TIMESTAMPTZ` | Default `now()` |

> An active row in `admin_profiles` **is** the Warden role. Public signup for this table is permanently disabled.

#### 3. `outpass_requests`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `BIGINT` | Primary Key (Auto-increment Pass Number starting at `#1001`) |
| `student_id` | `UUID` | Foreign Key $\rightarrow$ `student_profiles(id)` |
| `from_date` | `DATE` | Not Null (cannot be in the past) |
| `to_date` | `DATE` | Not Null (`>= from_date`) |
| `total_days` | `INTEGER` | Auto-calculated inclusive days |
| `out_time` | `TEXT` | e.g., `08:30 AM` |
| `in_time` | `TEXT` | e.g., `06:00 PM` |
| `reason` | `TEXT` | Not Null |
| `destination_address` | `TEXT` | Not Null |
| `status` | `TEXT` | `'Pending'` \| `'Approved'` \| `'Rejected'` (Default `'Pending'`) |
| `warden_remarks` | `TEXT` | Nullable (optional note or rejection reason) |
| `action_by` | `UUID` | Foreign Key $\rightarrow$ `admin_profiles(id)` (Warden who acted) |
| `action_time` | `TIMESTAMPTZ` | Nullable (IST timestamp of approval/rejection) |
| `return_time` | `TIMESTAMPTZ` | Nullable (logged when student returns) |
| `return_status` | `TEXT` | `'Not Returned'` \| `'On Time'` \| `'Late Return'` |
| `pdf_url` | `TEXT` | Nullable (stored reference or regenerated on demand) |
| `created_at` | `TIMESTAMPTZ` | Default `now()` |

#### 4. `notices`
| Column | Type | Constraints / Notes |
| :--- | :--- | :--- |
| `id` | `UUID` | Primary Key (`gen_random_uuid()`) |
| `notice_code` | `TEXT` | Unique (e.g., `WR-2026/N-101`) |
| `title` | `TEXT` | Not Null |
| `category` | `TEXT` | General / Curfew / Holiday / Exam / Urgent |
| `audience` | `TEXT` | All Hostels / Specific Block |
| `priority` | `TEXT` | `'Normal'` \| `'Urgent'` |
| `content` | `TEXT` | Not Null |
| `attachment_url` | `TEXT` | Nullable — path in `notice-attachments` bucket |
| `published_by` | `UUID` | Foreign Key $\rightarrow$ `admin_profiles(id)` |
| `publish_date` | `TIMESTAMPTZ` | Default `now()` |
| `expiry_date` | `DATE` | Nullable |

### 6.2 Auto-Link Trigger (Auth User $\rightarrow$ Profile Row)
A single trigger, `public.link_auth_identity()` on `AFTER INSERT ON auth.users`, binds the new Auth user to its pre-loaded profile:
* **Student match:** `student_profiles` row whose lowercase `email` matches and `is_active = true` → `auth_user_id` bound; full student access granted.
* **Otherwise, Admin match:** `admin_profiles` row whose lowercase `internal_email` matches and `is_active = true` → `auth_user_id` bound; Warden access granted.
* **Placeholder row:** an `unclaimed_<roll_no>@gcoeara.local` row never matches a Google email; `POST /api/auth/claim-student` binds it after roll + phone/card verification.
* **No Match:** `auth_user_id` remains unlinked; the frontend keeps the session and shows the **"Verify Your Hostel Record"** claim form. Only a failed claim or an inactive student is signed out.

### 6.3 Private Supabase Storage Buckets
* `student-photos/` — Holds the 70 student profile images, accessed only via short-lived signed URLs.
* `warden-signatures/` — Holds the Warden's transparent PNG signature used during PDF generation.
* `notice-attachments/` — Holds official PDF/image/DOCX notice attachments restricted to authenticated users.

---

## 7. Core API Endpoints (Node.js + Express)

| Method | Endpoint | Role | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/me` | Student / Warden | Verifies JWT, checks allowlist (`is_active`), returns user profile + signed photo URL. Returns `404 { error: 'UNCLAIMED' }` when no roster row is linked. |
| `POST` | `/api/auth/claim-student` | Public (Google JWT) | Claims an unclaimed roster row by `roll_no` + `student_phone` or `leaving_form_card_no`; writes the Google email + `auth_user_id` and returns the profile. |
| `POST` | `/api/auth/warden-register` | Public (setup code) | One-time Warden setup: verifies `WARDEN_SETUP_CODE`, creates the Supabase Auth user + `admin_profiles` row. `409` if already registered. |
| `POST` | `/api/auth/warden-login` | Public | Maps `warden_id` + `password` to internal Supabase Auth credentials and returns session. |
| `POST` | `/api/outpasses` | Student | Validates dates/inputs (`zod`) and creates a new `Pending` outpass request. |
| `GET` | `/api/outpasses/mine` | Student | Returns logged-in student's current and historical outpasses. |
| `GET` | `/api/outpasses/:id/pdf` | Student / Warden | Generates and streams the official signed PDF Gate Pass (only if `Approved`). |
| `GET` | `/api/warden/outpasses` | Warden | Lists all requests with search, status, hostel, and date filters + KPI counts. |
| `PATCH` | `/api/warden/outpasses/:id/decision` | Warden | Approves or rejects a request; asynchronously triggers PDF email + Parent SMS on approval. |
| `PATCH` | `/api/warden/outpasses/:id/return` | Warden | Marks student returned and auto-calculates `On Time` vs `Late Return`. |
| `GET` / `POST` / `PATCH` | `/api/warden/students` | Warden | View, add, update, or toggle `is_active` for the 70-student directory. |
| `GET` | `/api/warden/export` | Warden | Streams filtered `.xlsx` leave register via `exceljs`. |
| `GET` / `POST` / `DELETE` | `/api/notices` | Student (`GET`) / Warden (`ALL`) | Lists active hostel notices or publishes/removes notices with file attachments. |

---

## 8. Security & Non-Functional Requirements

* **Dual-Layer RBAC:** Enforced in both Express API middleware (verifying Supabase JWTs) and Supabase Row-Level Security (RLS). Students can never read other students' passes, phone numbers, or Warden endpoints.
* **Roster Allowlist Protection:** Non-registered Google accounts are blocked immediately upon callback and cannot submit forms or view hostel notices.
* **Immutable Student Identity:** Outpass requests pull student Name, Roll No., Card No., Room No., and Parent/Guardian Phones directly from `student_profiles` on the backend—preventing client-side tampering.
* **Claim Hardening:** `POST /api/auth/claim-student` requires a valid Google JWT, matches only `auth_user_id IS NULL AND is_active = true` rows, verifies roll + student phone or leaving card number, is rate-limited, and returns a generic `CLAIM_FAILED` so roll numbers cannot be enumerated. The UI signs the student out after a failed retry or on `ALREADY_CLAIMED`/`EMAIL_IN_USE`.
* **Secret Hygiene:** `SUPABASE_SERVICE_ROLE_KEY`, `WARDEN_SETUP_CODE`, SMTP/Resend keys, and SMS webhook URLs live exclusively in server `.env` and cloud environment dashboards (never in React code or GitHub). `WARDEN_SETUP_CODE` is only needed for the first Warden registration and should be rotated afterwards.
* **Non-Blocking Performance:** Warden approval updates PostgreSQL and returns to the UI in `< 500ms`; PDF rendering, email sending, and parent SMS dispatch run asynchronously.
* **Responsive Design:** Mobile-first (`360px+`) for Students; desktop-optimized (`1024px+`) for Wardens.

---

## 9. Proposed Repository Structure

```text
hostel-leave-portal/
├── PRD.md                       # Final Product Requirements Document
├── design.md                    # UI/UX Design System & Screen Specs
├── process.md                   # Phase-wise build & deployment protocol
├── client/                      # React + Vite Frontend (.jsx & .css)
│   ├── public/
│   │   ├── GOV.png              # Official college crest (favicon, header, PDF letterhead)
│   │   └── gov.jpg              # Campus photograph (landing hero & campus visuals)
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/              # Button, Input, Select, Card, StatusBadge, Modal, Skeleton, EmptyState
│   │   │   └── layout/          # StudentLayout, WardenLayout, ProtectedRoute
│   │   ├── context/             # AuthContext.jsx (Google allowlist & session state)
│   │   ├── pages/
│   │   │   ├── LandingPage.jsx
│   │   │   ├── student/         # StudentDashboard, ApplyOutpass, MyPasses, StudentNotices
│   │   │   └── warden/          # WardenLogin, WardenDashboard, ReturnTracker, StudentsDirectory, ManageNotices
│   │   ├── services/            # supabaseClient.js, api.js
│   │   └── styles/              # tokens.css, global.css
│   └── package.json
├── server/                      # Node.js + Express Backend
│   ├── config/                  # supabase.js
│   ├── routes/                  # auth.routes.js, outpass.routes.js, warden.routes.js, notices.routes.js
│   ├── middleware/              # authMiddleware.js (JWT + Role Guard)
│   ├── services/                # pdfGenerator.js, emailService.js, parentSmsService.js, excelExport.js
│   ├── scripts/                 # importStudents.js
│   ├── index.js
│   └── package.json
└── supabase/                    # Version-controlled SQL (run in Supabase SQL Editor)
    ├── 01_schema.sql            # student_profiles, admin_profiles, outpass_requests, notices
    ├── 02_trigger.sql           # link_auth_identity() on AFTER INSERT auth.users
    ├── 03_rls_policies.sql      # RLS for all four tables
    └── 04_storage_buckets.sql   # 3 private buckets + storage access policies
```

---

## 10. Build & Deployment Roadmap

1. **Phase 0 — Repo Skeleton & Design Tokens:** Scaffold `client/` and `server/`, place `GOV.png`, translate `design.md` into `tokens.css`, and build reusable UI primitives.
2. **Phase 1 — Supabase Schema, Trigger & RLS:** Create `student_profiles`, `admin_profiles`, `outpass_requests`, `notices`, the auth auto-link trigger, RLS policies, and the 3 private storage buckets.
3. **Phase 2 — Roster Import & Warden Registration Setup:** Run `importStudents.js` on the roster sheet (shared-Gmail rows become claimable placeholders), complete one-time Warden registration via `/api/auth/warden-register` (`WARDEN_SETUP_CODE`), link student photos, and enable Google OAuth.
4. **Phase 3 & 4 — Node.js Backend & Automation:** Build Express API routes, the self-service student claim endpoint, JWT/Role middleware, `zod` validation, `pdf-lib` pass generator, email/parent SMS services, notices, and `exceljs` exports.
5. **Phase 5 to 7 — React Frontend:** Build `LandingPage.jsx` + `WardenLogin.jsx`, then build the Student Portal and Warden Portal one screen at a time.
6. **Phase 8 — QA & Live Campus Deployment:** Run security/RBAC audit, deploy Frontend to Vercel and Backend to Render, and conduct live pilot testing.