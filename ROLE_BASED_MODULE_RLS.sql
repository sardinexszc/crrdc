-- ============================================================================
-- ROLE-BASED MODULE RLS (WITH SUPER ACCOUNT OVERRIDE)
-- ============================================================================
-- Super account (full access to all protected module tables):
--   crrdc@clsu.edu.ph
--
-- Module split:
--   administrative -> documents, academic_employees, non_academic_employees
--   information_communication -> content, projects, services, extension tables
--
-- Safe to run multiple times.
-- ============================================================================

-- Helper: read app role from public.users for the current auth user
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

-- Helper: super account check by JWT email
CREATE OR REPLACE FUNCTION public.is_crrdc_super_account()
RETURNS boolean
LANGUAGE sql
STABLE
AS $$
  SELECT LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'crrdc@clsu.edu.ph';
$$;

-- Helper: final module access decision
CREATE OR REPLACE FUNCTION public.can_access_module(target_module text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    public.is_crrdc_super_account()
    OR (
      CASE
        WHEN public.current_app_role() IN ('administrative', 'admin', 'administrator')
          THEN LOWER(target_module) = 'administrative'
        WHEN public.current_app_role() IN (
          'information_communication',
          'informationandcommunication',
          'information_&_communication',
          'icd'
        )
          THEN LOWER(target_module) = 'information_communication'
        ELSE false
      END
    );
$$;

GRANT EXECUTE ON FUNCTION public.current_app_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_crrdc_super_account() TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_module(text) TO authenticated;

DO $$
DECLARE
  r RECORD;
  policy_row RECORD;
  v_table_name text;
  v_module_name text;
BEGIN
  FOR r IN
    SELECT *
    FROM (VALUES
      ('documents', 'administrative'),
      ('academic_employees', 'administrative'),
      ('non_academic_employees', 'administrative'),

      ('hero_section', 'information_communication'),
      ('about_section', 'information_communication'),
      ('mission_vision', 'information_communication'),
      ('impact_section', 'information_communication'),
      ('activities', 'information_communication'),
      ('cta_section', 'information_communication'),
      ('contact_section', 'information_communication'),
      ('content_editorial_status', 'information_communication'),
      ('projects', 'information_communication'),
      ('services', 'information_communication'),
      ('extension_activities', 'information_communication'),
      ('extension_activity_events', 'information_communication')
    ) AS t(table_name, module_name)
  LOOP
    v_table_name := r.table_name;
    v_module_name := r.module_name;

    IF to_regclass(format('public.%I', v_table_name)) IS NULL THEN
      RAISE NOTICE 'Skipping missing table: public.%', v_table_name;
      CONTINUE;
    END IF;

    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', v_table_name);

    FOR policy_row IN
      SELECT policyname
      FROM pg_policies p
      WHERE p.schemaname = 'public'
        AND p.tablename = v_table_name
    LOOP
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', policy_row.policyname, v_table_name);
    END LOOP;

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT USING (public.can_access_module(%L))',
      v_table_name || '_module_select',
      v_table_name,
      v_module_name
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT WITH CHECK (public.can_access_module(%L))',
      v_table_name || '_module_insert',
      v_table_name,
      v_module_name
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE USING (public.can_access_module(%L)) WITH CHECK (public.can_access_module(%L))',
      v_table_name || '_module_update',
      v_table_name,
      v_module_name,
      v_module_name
    );

    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE USING (public.can_access_module(%L))',
      v_table_name || '_module_delete',
      v_table_name,
      v_module_name
    );
  END LOOP;
END $$;

-- Optional verification queries:
-- SELECT tablename, policyname, cmd
-- FROM pg_policies
-- WHERE schemaname = 'public'
--   AND tablename IN (
--     'documents','academic_employees','non_academic_employees',
--     'hero_section','about_section','mission_vision','impact_section','activities',
--     'cta_section','contact_section','content_editorial_status',
--     'projects','services','extension_activities','extension_activity_events'
--   )
-- ORDER BY tablename, policyname;
