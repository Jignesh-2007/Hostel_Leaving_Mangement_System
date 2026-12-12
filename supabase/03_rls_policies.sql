-- =============================================================================
-- 03_rls_policies.sql — Row Level Security
--
-- Students : read their own student_profiles row, read/insert their own
--            outpasses while is_active = true, read unexpired notices.
-- Wardens  : full management of both profile tables, outpasses and notices.
--
-- Idempotent: safe to run more than once.
-- =============================================================================

alter table public.student_profiles  enable row level security;
alter table public.admin_profiles    enable row level security;
alter table public.outpass_requests  enable row level security;
alter table public.notices           enable row level security;

-- -----------------------------------------------------------------------------
-- Helper functions.
--
-- Policies on a profile table cannot query that same table without recursing,
-- so all lookups go through SECURITY DEFINER functions. They read the caller's
-- identity from auth.uid() and are locked to an empty search_path.
-- -----------------------------------------------------------------------------
create or replace function public.current_student_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select sp.id
    from public.student_profiles sp
   where sp.auth_user_id = auth.uid()
   limit 1;
$$;

create or replace function public.current_student_is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(
    (select sp.is_active
       from public.student_profiles sp
      where sp.auth_user_id = auth.uid()
      limit 1),
    false
  );
$$;

create or replace function public.is_warden()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.admin_profiles ap
     where ap.auth_user_id = auth.uid()
       and ap.is_active = true
  );
$$;

-- Security-definer functions are not callable by anonymous users.
revoke all on function public.current_student_id()        from public, anon;
revoke all on function public.current_student_is_active()  from public, anon;
revoke all on function public.is_warden()                  from public, anon;

grant execute on function public.current_student_id()        to authenticated;
grant execute on function public.current_student_is_active()  to authenticated;
grant execute on function public.is_warden()                  to authenticated;

-- -----------------------------------------------------------------------------
-- student_profiles
-- -----------------------------------------------------------------------------
drop policy if exists "student_profiles_read_own" on public.student_profiles;
create policy "student_profiles_read_own"
  on public.student_profiles
  for select
  to authenticated
  using (auth_user_id = auth.uid());

drop policy if exists "student_profiles_warden_manage" on public.student_profiles;
create policy "student_profiles_warden_manage"
  on public.student_profiles
  for all
  to authenticated
  using (public.is_warden())
  with check (public.is_warden());

-- Students never update/insert/delete their row: the roster is server-managed.

-- -----------------------------------------------------------------------------
-- admin_profiles — no student access at all
-- -----------------------------------------------------------------------------
drop policy if exists "admin_profiles_read_own" on public.admin_profiles;
create policy "admin_profiles_read_own"
  on public.admin_profiles
  for select
  to authenticated
  using (auth_user_id = auth.uid());

drop policy if exists "admin_profiles_warden_manage" on public.admin_profiles;
create policy "admin_profiles_warden_manage"
  on public.admin_profiles
  for all
  to authenticated
  using (public.is_warden())
  with check (public.is_warden());

-- -----------------------------------------------------------------------------
-- outpass_requests
-- -----------------------------------------------------------------------------
drop policy if exists "outpasses_student_read_own" on public.outpass_requests;
create policy "outpasses_student_read_own"
  on public.outpass_requests
  for select
  to authenticated
  using (
    student_id = public.current_student_id()
    and public.current_student_is_active()
  );

drop policy if exists "outpasses_student_insert_own" on public.outpass_requests;
create policy "outpasses_student_insert_own"
  on public.outpass_requests
  for insert
  to authenticated
  with check (
    student_id = public.current_student_id()
    and public.current_student_is_active()
    and status = 'Pending'
    and action_by is null
    and action_time is null
    and return_time is null
    and return_status = 'Not Returned'
  );

drop policy if exists "outpasses_warden_manage" on public.outpass_requests;
create policy "outpasses_warden_manage"
  on public.outpass_requests
  for all
  to authenticated
  using (public.is_warden())
  with check (public.is_warden());

-- -----------------------------------------------------------------------------
-- notices
-- -----------------------------------------------------------------------------
drop policy if exists "notices_authenticated_read_active" on public.notices;
create policy "notices_authenticated_read_active"
  on public.notices
  for select
  to authenticated
  using (expiry_date is null or expiry_date >= current_date);

drop policy if exists "notices_warden_manage" on public.notices;
create policy "notices_warden_manage"
  on public.notices
  for all
  to authenticated
  using (public.is_warden())
  with check (public.is_warden());

-- -----------------------------------------------------------------------------
-- Table privileges.
--
-- RLS decides which ROWS a caller may touch; these grants decide whether the
-- authenticated role may touch the table at all. Supabase sets similar default
-- privileges, but stating them here keeps the scripts self-contained. The
-- service role key used by Express bypasses both layers.
-- -----------------------------------------------------------------------------
grant usage on schema public to authenticated;

grant select, insert, update, delete on public.student_profiles to authenticated;
grant select, insert, update, delete on public.admin_profiles to authenticated;
grant select, insert, update, delete on public.outpass_requests to authenticated;
grant select, insert, update, delete on public.notices to authenticated;
