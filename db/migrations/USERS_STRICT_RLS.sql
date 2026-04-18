-- ============================================================================
-- STRICT USERS TABLE RLS + ONBOARDING GUARD
-- ============================================================================
-- Goals:
-- 1) New users can create only their own profile row.
-- 2) Regular users can read/update only their own profile.
-- 3) Only super account (crrdc@clsu.edu.ph) can approve users (role/is_active changes)
--    and manage all user rows.
--
-- Safe to run multiple times.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_crrdc_super_account()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'crrdc@clsu.edu.ph';
$$;

GRANT EXECUTE ON FUNCTION public.is_crrdc_super_account() TO authenticated;

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  p RECORD;
BEGIN
  FOR p IN
    SELECT policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'users'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.users', p.policyname);
  END LOOP;
END $$;

CREATE POLICY users_select_self_or_super
  ON public.users
  FOR SELECT
  USING (auth.uid() = id OR public.is_crrdc_super_account());

CREATE POLICY users_insert_self_or_super
  ON public.users
  FOR INSERT
  WITH CHECK (auth.uid() = id OR public.is_crrdc_super_account());

CREATE POLICY users_update_self_or_super
  ON public.users
  FOR UPDATE
  USING (auth.uid() = id OR public.is_crrdc_super_account())
  WITH CHECK (auth.uid() = id OR public.is_crrdc_super_account());

CREATE POLICY users_delete_super_only
  ON public.users
  FOR DELETE
  USING (public.is_crrdc_super_account());

CREATE OR REPLACE FUNCTION public.enforce_users_update_guard()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF public.is_crrdc_super_account() THEN
    RETURN NEW;
  END IF;

  IF auth.uid() IS DISTINCT FROM OLD.id THEN
    RAISE EXCEPTION 'You can only update your own profile.';
  END IF;

  IF NEW.role IS DISTINCT FROM OLD.role THEN
    RAISE EXCEPTION 'Only super account can change roles.';
  END IF;

  IF NEW.is_active IS DISTINCT FROM OLD.is_active THEN
    RAISE EXCEPTION 'Only super account can change approval status.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_users_update_guard ON public.users;
CREATE TRIGGER trg_users_update_guard
BEFORE UPDATE ON public.users
FOR EACH ROW
EXECUTE FUNCTION public.enforce_users_update_guard();

-- Suggested onboarding convention:
-- - Signup inserts role='pending', is_active=false
-- - Super account approves by setting role in ('administrative','information_communication')
--   and is_active=true
