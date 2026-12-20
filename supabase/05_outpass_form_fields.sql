-- =============================================================================
-- 05_outpass_form_fields.sql — Student Outpass Application extra fields
--
-- Adds the college leaving-form fields collected on /student/apply:
--   • year_semester        e.g. "(SE) 3rd Semester"
--   • parent_address       parent / guardian residential address
--   • undertaking_accepted explicit digital undertaking confirmation
--
-- Idempotent: safe to run more than once in the Supabase SQL Editor.
-- =============================================================================

alter table public.outpass_requests
  add column if not exists year_semester text,
  add column if not exists parent_address text,
  add column if not exists undertaking_accepted boolean not null default false;

comment on column public.outpass_requests.year_semester is
  'Student year and semester at the time of application, e.g. (SE) 3rd Semester.';
comment on column public.outpass_requests.parent_address is
  'Parent / guardian residential address provided on the leave application.';
comment on column public.outpass_requests.undertaking_accepted is
  'Explicit student digital undertaking acceptance before submission.';
