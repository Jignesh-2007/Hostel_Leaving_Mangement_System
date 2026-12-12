
google-oauth
-- =============================================================================


-- 02_trigger.sql — sign-in auto-link
--
-- Any new Supabase Auth user is bound to its pre-loaded profile row:
--   1. student_profiles — matched by lowercase email (Google OAuth students).
--   2. admin_profiles   — matched by lowercase internal_email (warden accounts),
--                         only when no student row matched.
--
-- Idempotent: safe to run more than once.
-- =============================================================================

-- SECURITY DEFINER so the trigger (running as the auth service) may write to
-- the profile tables without an RLS policy for the auth role.
create or replace function public.link_auth_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Try the student roster first: only an unclaimed, active row is linked.
  update public.student_profiles sp
     set auth_user_id = new.id
   where sp.auth_user_id is null
     and sp.is_active = true
     and new.email is not null
     and lower(btrim(sp.email)) = lower(btrim(new.email));

  -- Otherwise try the administration table.
  if not found then
    update public.admin_profiles ap
       set auth_user_id = new.id
     where ap.auth_user_id is null
       and ap.is_active = true
       and new.email is not null
       and lower(btrim(ap.internal_email)) = lower(btrim(new.email));
  end if;

  return new;
end;
$$;

comment on function public.link_auth_identity() is
  'AFTER INSERT on auth.users: binds auth_user_id to an active student_profiles or admin_profiles row.';

-- Recreate the trigger so re-running this file leaves exactly one trigger.
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.link_auth_identity();

-- Remove the pre-split function if this database ran the old script.
drop function if exists public.link_google_student();

-- -----------------------------------------------------------------------------
-- One-time backfill for auth users that existed before this trigger was
-- installed (no-op on a fresh project). Safe to re-run. Students win ties.
-- -----------------------------------------------------------------------------
update public.student_profiles sp
   set auth_user_id = u.id
  from auth.users u
 where sp.auth_user_id is null
   and sp.is_active = true
   and u.email is not null
   and lower(btrim(sp.email)) = lower(btrim(u.email));

update public.admin_profiles ap
   set auth_user_id = u.id
  from auth.users u
 where ap.auth_user_id is null
   and ap.is_active = true
   and u.email is not null
   and lower(btrim(ap.internal_email)) = lower(btrim(u.email))
   and not exists (
     select 1
       from public.student_profiles sp
      where sp.auth_user_id = u.id
   );
