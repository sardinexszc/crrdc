-- SUGGESTION 1: Database-driven roles — Super Admin seed
-- Run this migration in Supabase BEFORE deploying the code changes.
-- After this migration, the super admin account is fully DB-driven;
-- no hardcoded email bypasses remain in the codebase.

BEGIN;

-- Ensure super admin is in email_whitelist so they can complete the OAuth flow
-- Note: email_whitelist.role currently allows only 'administrative' or
-- 'information_communication', so we store 'administrative' here.
INSERT INTO public.email_whitelist (email, full_name, role, employee_type, is_active)
VALUES ('crrdc@clsu.edu.ph', 'CRRDC Super Admin', 'administrative', 'non_academic', true)
ON CONFLICT (email) DO UPDATE
  SET role        = 'administrative',
  is_active   = true;

-- Promote the existing users row to super_admin (if already provisioned)
-- The strict users trigger relies on JWT context (auth.jwt/auth.uid), which is
-- not present in direct SQL editor execution. Temporarily disable this trigger
-- for this controlled migration update, then enable it immediately after.
ALTER TABLE public.users DISABLE TRIGGER trg_users_update_guard;

UPDATE public.users
SET role       = 'super_admin',
    is_active  = true,
    updated_at = now()
WHERE lower(email) = 'crrdc@clsu.edu.ph';

ALTER TABLE public.users ENABLE TRIGGER trg_users_update_guard;

COMMIT;
