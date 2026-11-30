-- Phase 0 security fixes (2026-11-30). Review before applying to production.
-- 1. user_profiles: had RLS disabled, so the public anon key could read staff PII.
--    The faculties-staff page reads/writes it from the browser, so approved staff
--    keep full access; everyone else can only read their own row.
-- 2. email_whitelist: any logged-in user could read and edit it. All app access
--    goes through the service role (API routes + auth callback), so remove the
--    client policies entirely.
-- 3. users INSERT: a self-insert could set any role. Self-inserts may now only
--    create an inactive pending row. (New accounts are created by the
--    handle_new_user trigger, which runs as the table owner and is unaffected.)

begin;

-- Helper: is the caller an active user with an approved role?
create or replace function public.is_approved_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.users u
    where u.id = auth.uid()
      and u.is_active = true
      and lower(coalesce(u.role, '')) in (
        'administrative', 'admin', 'administrator',
        'super', 'super_admin', 'superaccount', 'owner', 'root',
        'information_communication', 'icd'
      )
  );
$$;

revoke all on function public.is_approved_member() from public, anon;
grant execute on function public.is_approved_member() to authenticated;

-- 1. user_profiles
alter table public.user_profiles enable row level security;

drop policy if exists user_profiles_select on public.user_profiles;
drop policy if exists user_profiles_insert on public.user_profiles;
drop policy if exists user_profiles_update on public.user_profiles;
drop policy if exists user_profiles_delete on public.user_profiles;

create policy user_profiles_select on public.user_profiles
  for select to authenticated
  using (user_id = auth.uid() or public.is_approved_member());

create policy user_profiles_insert on public.user_profiles
  for insert to authenticated
  with check (public.is_approved_member());

create policy user_profiles_update on public.user_profiles
  for update to authenticated
  using (public.is_approved_member())
  with check (public.is_approved_member());

create policy user_profiles_delete on public.user_profiles
  for delete to authenticated
  using (public.is_approved_member());

-- 2. email_whitelist: service role only
drop policy if exists "Authenticated can manage whitelist" on public.email_whitelist;
drop policy if exists "Authenticated can read whitelist" on public.email_whitelist;
alter table public.email_whitelist enable row level security;

-- 3. users self-insert can only create a pending, inactive row
drop policy if exists users_insert_self_or_super on public.users;
create policy users_insert_self_or_super on public.users
  for insert
  with check (
    public.is_crrdc_super_account()
    or (
      auth.uid() = id
      and lower(coalesce(role, 'pending')) in ('pending', 'user')
      and coalesce(is_active, false) = false
    )
  );

commit;
