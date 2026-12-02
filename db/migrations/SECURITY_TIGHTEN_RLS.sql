-- Tighten row-level security found in the December 2026 security review.
--
-- 1. orders: "Anyone can view orders" let anonymous visitors read every order,
--    including customer names, emails and phone numbers, and "Authenticated
--    users can manage orders" let any signed-in account (even pending) change
--    them. Orders are only used by the administrative portal (/orders,
--    /settings export), so limit them to the administrative module.
-- 2. system_backups: readable by everyone. Only the server reads it, through
--    the service role, so no client policy is needed.
-- 3. Portal tables that any signed-in account could read or change, including
--    accounts still waiting for approval: limit them to approved staff
--    (is_approved_member: active users row with a staff role).
--
-- The public website keeps its own read policies (PUBLIC_CONTENT_READ.sql).

begin;

-- 1. orders
drop policy if exists "Anyone can view orders" on public.orders;
drop policy if exists "Authenticated users can manage orders" on public.orders;
create policy orders_module_select on public.orders
  for select to authenticated using (public.can_access_module('administrative'));
create policy orders_module_insert on public.orders
  for insert to authenticated with check (public.can_access_module('administrative'));
create policy orders_module_update on public.orders
  for update to authenticated
  using (public.can_access_module('administrative'))
  with check (public.can_access_module('administrative'));
create policy orders_module_delete on public.orders
  for delete to authenticated using (public.can_access_module('administrative'));

-- 2. system_backups
drop policy if exists "Enable read access for all users" on public.system_backups;

-- 3. Approved staff only.
drop policy if exists authenticated_all_content_versions on public.content_versions;
create policy content_versions_staff_all on public.content_versions
  for all to authenticated using (public.is_approved_member()) with check (public.is_approved_member());

drop policy if exists authenticated_all_emp_doc_expiry on public.employee_document_expiry;
create policy employee_document_expiry_staff_all on public.employee_document_expiry
  for all to authenticated using (public.is_approved_member()) with check (public.is_approved_member());

drop policy if exists authenticated_all_ext_attendance on public.extension_activity_attendance;
create policy extension_activity_attendance_staff_all on public.extension_activity_attendance
  for all to authenticated using (public.is_approved_member()) with check (public.is_approved_member());

drop policy if exists authenticated_all_project_approvals on public.project_approvals;
create policy project_approvals_staff_all on public.project_approvals
  for all to authenticated using (public.is_approved_member()) with check (public.is_approved_member());

drop policy if exists authenticated_all_project_milestones on public.project_milestones;
create policy project_milestones_staff_all on public.project_milestones
  for all to authenticated using (public.is_approved_member()) with check (public.is_approved_member());

drop policy if exists authenticated_all_service_availability on public.service_availability;
create policy service_availability_staff_all on public.service_availability
  for all to authenticated using (public.is_approved_member()) with check (public.is_approved_member());

drop policy if exists authenticated_all_service_link_checks on public.service_link_checks;
create policy service_link_checks_staff_all on public.service_link_checks
  for all to authenticated using (public.is_approved_member()) with check (public.is_approved_member());

drop policy if exists documents_read_all_authenticated on public.documents;
create policy documents_staff_read on public.documents
  for select to authenticated using (public.is_approved_member());

drop policy if exists projects_read_all_authenticated on public.projects;
create policy projects_staff_read on public.projects
  for select to authenticated using (public.is_approved_member());

drop policy if exists services_read_all_authenticated on public.services;
create policy services_staff_read on public.services
  for select to authenticated using (public.is_approved_member());

drop policy if exists extension_activities_read_all_authenticated on public.extension_activities;
create policy extension_activities_staff_read on public.extension_activities
  for select to authenticated using (public.is_approved_member());

drop policy if exists "Notifications read" on public.notifications;
drop policy if exists "Notifications insert" on public.notifications;
drop policy if exists "Notifications update" on public.notifications;
create policy notifications_staff_read on public.notifications
  for select to authenticated using (public.is_approved_member());
create policy notifications_staff_insert on public.notifications
  for insert to authenticated with check (public.is_approved_member());
create policy notifications_staff_update on public.notifications
  for update to authenticated using (public.is_approved_member()) with check (public.is_approved_member());

commit;
