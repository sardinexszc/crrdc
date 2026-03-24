-- =============================================================================
-- EMAIL WHITELIST MIGRATION
-- Creates the email_whitelist table for portal access control.
-- Employees listed here can authenticate via Google OAuth.
-- Run this in the Supabase SQL editor.
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.email_whitelist (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL,
  full_name TEXT,
  role TEXT NOT NULL DEFAULT 'information_communication'
    CHECK (role IN ('administrative', 'information_communication')),
  employee_type TEXT NOT NULL DEFAULT 'non_academic'
    CHECK (employee_type IN ('academic', 'non_academic')),
  division TEXT,
  phone TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
  created_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  CONSTRAINT email_whitelist_email_unique UNIQUE (email)
);

ALTER TABLE public.email_whitelist ENABLE ROW LEVEL SECURITY;

-- Allow authenticated users to read (needed for auth callback check via service role)
CREATE POLICY "Authenticated can read whitelist"
  ON public.email_whitelist FOR SELECT
  USING (auth.role() = 'authenticated');

-- Allow authenticated users to manage entries
CREATE POLICY "Authenticated can manage whitelist"
  ON public.email_whitelist FOR ALL
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- =============================================================================
-- CLEANUP: Remove all existing users and profiles except the super admin.
-- WARNING: This is destructive. Back up your data before running.
-- =============================================================================

DELETE FROM public.user_profiles
WHERE user_id IN (
  SELECT id FROM public.users
  WHERE email != 'crrdc@clsu.edu.ph'
);

DELETE FROM public.users
WHERE email != 'crrdc@clsu.edu.ph';

-- NOTE: To also remove these users from Supabase Auth (auth.users table),
-- run the following (requires service_role / superuser access):
--
-- DELETE FROM auth.users WHERE email != 'crrdc@clsu.edu.ph';
--
-- Alternatively, delete them via the Supabase dashboard Authentication > Users.
