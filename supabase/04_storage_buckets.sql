-- =============================================================================
-- 04_storage_buckets.sql — private storage buckets + access policies
--
-- Buckets:
--   student-photos      roster photos      {roll_no}.jpg
--   warden-signatures   transparent PNG    used when rendering the PDF pass
--   notice-attachments  pdf / jpg / png / docx
--
-- All three are PRIVATE. The Express server reads them with the service role
-- key (which bypasses RLS) and hands the client short-lived signed URLs.
--
-- Idempotent: safe to run more than once.
-- Run AFTER 01–03: the policies below call public.is_warden() from 03.
-- =============================================================================

insert into storage.buckets (id, name, public)
values
  ('student-photos',     'student-photos',     false),
  ('warden-signatures',  'warden-signatures',  false),
  ('notice-attachments', 'notice-attachments', false)
on conflict (id) do update
  set public = false;

-- -----------------------------------------------------------------------------
-- student-photos
-- -----------------------------------------------------------------------------
drop policy if exists "student_photos_warden_manage" on storage.objects;
create policy "student_photos_warden_manage"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'student-photos' and public.is_warden())
  with check (bucket_id = 'student-photos' and public.is_warden());

drop policy if exists "student_photos_student_read_own" on storage.objects;
create policy "student_photos_student_read_own"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'student-photos'
    and name = (
      select sp.photo_url
        from public.student_profiles sp
       where sp.auth_user_id = auth.uid()
       limit 1
    )
  );

-- -----------------------------------------------------------------------------
-- warden-signatures — only wardens touch the signature asset
-- -----------------------------------------------------------------------------
drop policy if exists "warden_signatures_warden_manage" on storage.objects;
create policy "warden_signatures_warden_manage"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'warden-signatures' and public.is_warden())
  with check (bucket_id = 'warden-signatures' and public.is_warden());

-- -----------------------------------------------------------------------------
-- notice-attachments — every signed-in user reads, wardens write
-- -----------------------------------------------------------------------------
drop policy if exists "notice_attachments_read_authenticated" on storage.objects;
create policy "notice_attachments_read_authenticated"
  on storage.objects
  for select
  to authenticated
  using (bucket_id = 'notice-attachments');

drop policy if exists "notice_attachments_warden_manage" on storage.objects;
create policy "notice_attachments_warden_manage"
  on storage.objects
  for all
  to authenticated
  using (bucket_id = 'notice-attachments' and public.is_warden())
  with check (bucket_id = 'notice-attachments' and public.is_warden());
