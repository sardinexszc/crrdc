-- SUGGESTION 1: Database-driven roles — Super Admin seed
-- Run this migration in Supabase BEFORE deploying the code changes.
-- After this migration, the super admin account is fully DB-driven;
-- no hardcoded email bypasses remain in the codebase.

BEGIN;

-- Ensure super admin is in email_whitelist so they can complete the OAuth flow
INSERT INTO public.email_whitelist (email, full_name, role, employee_type, is_active)
VALUES ('crrdc@clsu.edu.ph', 'CRRDC Super Admin', 'super_admin', 'non_academic', true)
ON CONFLICT (email) DO UPDATE
  SET role        = 'super_admin',
      is_active   = true,
      updated_at  = now();

-- Promote the existing users row to super_admin (if already provisioned)
UPDATE public.users
SET role       = 'super_admin',
    is_active  = true,
    updated_at = now()
WHERE lower(email) = 'crrdc@clsu.edu.ph';

COMMIT;
