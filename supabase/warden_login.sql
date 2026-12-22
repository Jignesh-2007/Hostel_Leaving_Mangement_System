
create or replace function public.warden_login(
    p_username text,
    p_password text
)
returns table (
    username text,
    warden_name text
)
language sql
security definer
set search_path = public, extensions
as $$
    select
        wc.username,
        wc.warden_name
    from public.warden_credentials wc
    where wc.username = p_username
      and wc.password_hash =
          crypt(p_password, wc.password_hash);
$$;

grant execute on function public.warden_login(text, text)
to anon, authenticated;
