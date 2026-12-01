-- Public website content + close the anonymous "administrative" fallback.
--
-- 1. current_app_role() used to fall back to 'administrative' when there was no
--    users row, which includes visitors who are not signed in (auth.uid() is
--    null). can_access_module('administrative') then returned true for them, so
--    anonymous requests could read and change academic_employees and
--    non_academic_employees. The fallback is now 'pending' (no module access).
--
-- 2. Visitors (anon) and signed-in users may read website content that is
--    switched on (is_active) and, for extension activities, published. Staff
--    keep their existing module policies for drafts and edits.
--
-- 3. products: drop the policy that showed every product (including hidden
--    ones) to everybody, and limit product edits to the administrative module
--    instead of any signed-in account.

begin;

-- 1. No module access without a users row.
create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path to 'public'
as $$
  select coalesce(
    (
      select lower(replace(replace(trim(role), '-', '_'), ' ', '_'))
      from public.users
      where id = auth.uid()
      limit 1
    ),
    'pending'
  );
$$;

-- 2. Public read of live website content.
drop policy if exists hero_section_public_read on public.hero_section;
create policy hero_section_public_read on public.hero_section
  for select to anon, authenticated using (is_active = true);

drop policy if exists about_section_public_read on public.about_section;
create policy about_section_public_read on public.about_section
  for select to anon, authenticated using (is_active = true);

drop policy if exists mission_vision_public_read on public.mission_vision;
create policy mission_vision_public_read on public.mission_vision
  for select to anon, authenticated using (is_active = true);

drop policy if exists impact_section_public_read on public.impact_section;
create policy impact_section_public_read on public.impact_section
  for select to anon, authenticated using (is_active = true);

drop policy if exists activities_public_read on public.activities;
create policy activities_public_read on public.activities
  for select to anon, authenticated using (is_active = true);

drop policy if exists cta_section_public_read on public.cta_section;
create policy cta_section_public_read on public.cta_section
  for select to anon, authenticated using (is_active = true);

drop policy if exists contact_section_public_read on public.contact_section;
create policy contact_section_public_read on public.contact_section
  for select to anon, authenticated using (is_active = true);

drop policy if exists services_public_read on public.services;
create policy services_public_read on public.services
  for select to anon, authenticated using (is_active = true);

drop policy if exists extension_activities_public_read on public.extension_activities;
create policy extension_activities_public_read on public.extension_activities
  for select to anon, authenticated
  using (is_active = true and editorial_status = 'published');

-- 3. Products.
drop policy if exists "Anyone can view products" on public.products;
drop policy if exists "Public can view products" on public.products;
drop policy if exists "Authenticated users can manage products" on public.products;

create policy products_public_read on public.products
  for select to anon, authenticated using (is_active = true);
create policy products_module_select on public.products
  for select to authenticated using (public.can_access_module('administrative'));
create policy products_module_insert on public.products
  for insert to authenticated with check (public.can_access_module('administrative'));
create policy products_module_update on public.products
  for update to authenticated
  using (public.can_access_module('administrative'))
  with check (public.can_access_module('administrative'));
create policy products_module_delete on public.products
  for delete to authenticated using (public.can_access_module('administrative'));

commit;
