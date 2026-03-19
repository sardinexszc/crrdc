-- ============================================================================
-- OWNERSHIP EDIT GUARD (READ ALL, EDIT OWN) FOR MODULE TABLES
-- ============================================================================
-- Goal:
-- 1) All authenticated users can view records.
-- 2) Users can insert records they own.
-- 3) Users can update/delete only records they created.
-- 4) Super admin account (crrdc@clsu.edu.ph) can still edit all records.
--
-- Targets:
--   public.documents
--   public.projects
--   public.services
--   public.extension_activities
--
-- Run once in Supabase SQL Editor. Safe to run repeatedly.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_crrdc_super_account()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'crrdc@clsu.edu.ph';
$$;

GRANT EXECUTE ON FUNCTION public.is_crrdc_super_account() TO authenticated;

ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.services ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.services ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.extension_activities ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES public.users(id) ON DELETE SET NULL;
ALTER TABLE public.extension_activities ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES public.users(id) ON DELETE SET NULL;

ALTER TABLE public.documents ALTER COLUMN created_by SET DEFAULT auth.uid();
ALTER TABLE public.projects ALTER COLUMN created_by SET DEFAULT auth.uid();
ALTER TABLE public.services ALTER COLUMN created_by SET DEFAULT auth.uid();
ALTER TABLE public.extension_activities ALTER COLUMN created_by SET DEFAULT auth.uid();

UPDATE public.documents
SET created_by = NULLIF(uploader_info ->> 'admin_id', '')::uuid
WHERE created_by IS NULL
  AND uploader_info IS NOT NULL
  AND uploader_info ? 'admin_id';

CREATE OR REPLACE FUNCTION public.set_record_owner_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.created_by IS NULL THEN
      NEW.created_by := auth.uid();
    END IF;
  END IF;

  NEW.updated_by := auth.uid();

  IF NEW.updated_at IS NULL THEN
    NEW.updated_at := now();
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_documents_owner_fields ON public.documents;
CREATE TRIGGER trg_documents_owner_fields
BEFORE INSERT OR UPDATE ON public.documents
FOR EACH ROW
EXECUTE FUNCTION public.set_record_owner_fields();

DROP TRIGGER IF EXISTS trg_projects_owner_fields ON public.projects;
CREATE TRIGGER trg_projects_owner_fields
BEFORE INSERT OR UPDATE ON public.projects
FOR EACH ROW
EXECUTE FUNCTION public.set_record_owner_fields();

DROP TRIGGER IF EXISTS trg_services_owner_fields ON public.services;
CREATE TRIGGER trg_services_owner_fields
BEFORE INSERT OR UPDATE ON public.services
FOR EACH ROW
EXECUTE FUNCTION public.set_record_owner_fields();

DROP TRIGGER IF EXISTS trg_extension_activities_owner_fields ON public.extension_activities;
CREATE TRIGGER trg_extension_activities_owner_fields
BEFORE INSERT OR UPDATE ON public.extension_activities
FOR EACH ROW
EXECUTE FUNCTION public.set_record_owner_fields();

DO $$
DECLARE
  t text;
  p RECORD;
BEGIN
  FOREACH t IN ARRAY ARRAY['documents', 'projects', 'services', 'extension_activities']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);

    FOR p IN
      SELECT policyname
      FROM pg_policies
      WHERE schemaname = 'public' AND tablename = t
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', p.policyname, t);
    END LOOP;

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (auth.role() = ''authenticated'')',
      t || '_read_all_authenticated',
      t
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.role() = ''authenticated'' AND created_by = auth.uid())',
      t || '_insert_own',
      t
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (auth.role() = ''authenticated'' AND (public.is_crrdc_super_account() OR created_by = auth.uid())) WITH CHECK (auth.role() = ''authenticated'' AND (public.is_crrdc_super_account() OR created_by = auth.uid()))',
      t || '_update_own_or_super',
      t
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (auth.role() = ''authenticated'' AND (public.is_crrdc_super_account() OR created_by = auth.uid()))',
      t || '_delete_own_or_super',
      t
    );
  END LOOP;
END $$;
