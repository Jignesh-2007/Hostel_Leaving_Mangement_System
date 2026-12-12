# pending.md — Deferred Backend Work & Team Review Items

> Created 2026-12-10. This file is the single source of truth for work that is **not** part of the current build stage.
> Nothing listed here is implemented yet. The QR code system has been removed from the product and is not pending.

---

## 1. Deferred Phase 4 — Backend Automation Services

**Status:** deferred. Implement only after the current frontend stages and a team decision on §2.

### 1.1 Official signed GCOEARA Gate Pass PDF generator

- **File:** `server/services/pdfGenerator.js` using `pdf-lib`.
- **No QR code.** The pass is identified by its Pass ID and the Warden's signature only.
- Contents: college letterhead with `GOV.png` crest, Pass ID (`#1001`), student photo fetched through a short-lived signed URL from `student-photos`, verified student details (name, roll no., card no., department, hostel type, room no.), leave schedule (`from_date`, `to_date`, `out_time`, `in_time`), and the Warden's transparent signature from `warden-signatures`.
- **Route:** `GET /api/outpasses/:id/pdf` — owner student or Warden only, `Approved` passes only, streams `application/pdf`.

### 1.2 Asynchronous student approval email service

- **File:** `server/services/emailService.js` via Nodemailer (Gmail SMTP) or Resend.
- Sends the approved gate pass PDF as an attachment to the student's registered email after `PATCH /api/warden/outpasses/:id/decision`.
- Fire-and-forget: wrapped in `Promise.resolve().then(...)` / `setImmediate`, errors logged without crashing or delaying the HTTP response.
- Must log a clean placeholder message when SMTP/Resend keys are absent in development.

### 1.3 Asynchronous parent alert webhook service

- **File:** `server/services/parentSmsService.js`.
- POSTs a structured payload to the configured Make.com / n8n / Fast2SMS webhook:
  `student_name`, `roll_no`, `father_phone`, `mother_phone`, `guardian_phone`, `from_date`, `to_date`, `destination`, `event_type`.
- Non-blocking; failures are logged only. Skips gracefully when the webhook URL is not configured.

### 1.4 Digital Notice Board backend routes

- **File:** `server/routes/notices.routes.js`.
- `GET /api/notices` — authenticated students and Wardens; returns active, non-expired notices with signed download URLs for attachments.
- `POST /api/notices` and `DELETE /api/notices/:id` — Warden only; uploads attachments (`.pdf`, `.jpg`, `.png`, `.docx`) to the private `notice-attachments` bucket.

### 1.5 Warden Student Directory routes & formatted Excel export

- `GET / POST / PATCH /api/warden/students` — list the roster, add a new admission, edit room/phone/contact fields, toggle `is_active`.
- `GET /api/warden/export` — streams a formatted `.xlsx` leave register (date range, hostel type, status filters) using `exceljs`.

---

## 2. Pending Team Review & Deployment Enhancements

**Status:** undecided. Each item changes schema, API contracts, or hosting behaviour — agree with the team before implementing.

| # | Item | Decision needed |
| :-: | :--- | :--- |
| **1** | **Free 10-minute keep-alive ping monitor** (UptimeRobot / Cron-job.org hitting `GET /api/health`) | Confirm the external monitor account, its 10-minute interval, and who owns the alert email, so Render and Supabase never sleep between hostel hours. |
| **2** | **Intermediate `Out` status** between `Approved` and `Returned` | Does "left the hostel" become a Warden click, a gate scan, or an automatic transition at `out_time`? Affects KPI definitions (`currentlyOutside`), the approval queue, and the return tracker. |
| **3** | **`Cancelled` and `Expired` pass statuses** + blocking overlapping leave dates | Requires a `status` check-constraint migration, an expiry rule, and a validation query that rejects a new request overlapping an existing `Pending`/`Approved` leave. Decide whether `Cancelled` is student-initiated and whether it needs a remark. |
| **4** | **Exact timestamp comparison for `On Time` vs `Late Return`** | Compare `return_time` against `to_date` + `in_time` (expected return) instead of the date alone. Decide the grace period (if any) and the timezone handling for IST. |
| **5** | **Hostel-block-specific Warden filtering** + target block selection on notices | `admin_profiles.hostel_assigned` currently exists but is unused. Decide one Warden per block vs many-to-many, whether notices carry an explicit target block, and how RLS scopes the queue for each Warden. |
| **6** | **Cache generated PDFs in Supabase Storage** instead of regenerating on demand | Adds a private `gate-passes` bucket (or reuses `notice-attachments`), a `pdf_url` cache-invalidation rule when a pass is re-issued, and removes per-request `pdf-lib` rendering. Decide storage retention for expired passes. |

---

## 3. Explicitly not pending

- **QR code generation, QR payloads, QR verification and the `qrcode` dependency** are removed from the product scope (see `PRD.md` and `Process.md`). Do not reintroduce them.
