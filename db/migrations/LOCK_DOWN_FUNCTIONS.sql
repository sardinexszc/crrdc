-- Lock down database functions flagged by the Supabase security advisor.
-- None of these are called by the app through /rest/v1/rpc.
--
-- 1. Trigger functions and the internal role helper should not be callable
--    directly by visitors or signed-in users. Triggers still fire normally:
--    EXECUTE is not checked when a trigger runs. current_app_role() is only
--    used inside can_access_module(), which runs as its owner.
-- 2. Pin search_path on functions that had none (prevents search_path
--    hijacking).
-- can_access_module() and is_approved_member() stay executable because RLS
-- policies call them.

revoke execute on function public.enforce_users_update_guard() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_record_owner_fields() from public, anon, authenticated;
revoke execute on function public.set_user_profiles_updated_at() from public, anon, authenticated;
revoke execute on function public.update_updated_at_column() from public, anon, authenticated;
revoke execute on function public.current_app_role() from public, anon, authenticated;

alter function public.is_crrdc_super_account() set search_path = public;
alter function public.set_user_profiles_updated_at() set search_path = public;
alter function public.update_updated_at_column() set search_path = public;
