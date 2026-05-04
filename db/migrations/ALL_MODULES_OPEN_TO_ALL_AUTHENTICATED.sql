-- ============================================================================
-- ALL MODULES OPEN TO ALL AUTHENTICATED USERS
-- ============================================================================
-- Removes role-based module restrictions so that every authenticated user
-- (regardless of their role: administrative, information_communication, etc.)
-- can read and write to all module tables.
--
-- Run this in the Supabase SQL editor to fix module access issues.
-- Safe to run multiple times.
-- ============================================================================

-- Update can_access_module to always return true for any authenticated user.
CREATE OR REPLACE FUNCTION public.can_access_module(target_module text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL;
$$;

-- Re-grant execute so the existing grants still work.
GRANT EXECUTE ON FUNCTION public.can_access_module(text) TO authenticated;

-- Also update current_app_role so it never falls back in unexpected ways.
-- Authenticated users are treated as having access everywhere.
-- (The function is still present for backward compatibility.)
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (
      SELECT LOWER(REPLACE(REPLACE(TRIM(role), '-', '_'), ' ', '_'))
      FROM public.users
      WHERE id = auth.uid()
      LIMIT 1
    ),
    'administrative'
  );
$$;

GRANT EXECUTE ON FUNCTION public.current_app_role() TO authenticated;

-- Verify: after running, any authenticated user should be able to SELECT
-- from hero_section, about_section, documents, email_whitelist, etc.
-- To confirm, run:
--   SELECT public.can_access_module('information_communication');
--   SELECT public.can_access_module('administrative');
-- Both should return true when called as an authenticated user.
