-- Phase 1: Unified users + faculty/staff profile foundation
-- Safe to run multiple times where possible.

BEGIN;

-- 1) Unified profile table (1:1 with users)
CREATE TABLE IF NOT EXISTS public.user_profiles (
  user_id uuid PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  employee_type text NOT NULL DEFAULT 'others'
    CHECK (employee_type IN ('academic','non_academic','contractual','part_time','others')),
  clsu_email text NOT NULL,
  clsu2_email text,
  division text NOT NULL DEFAULT '',
  phone text,
  avatar_url text,
  avatar_drive_meta jsonb,
  pds_url text,
  pds_drive_meta jsonb,
  cv_url text,
  cv_drive_meta jsonb,
  study_leave_doc_url text,
  study_leave_drive_meta jsonb,
  faculty_workload_url text,
  faculty_workload_drive_meta jsonb,
  idp_program text,
  idp_school text,
  idp_start_date date,
  idp_end_date date,
  idp_remarks text,
  source_employee_table text,
  source_employee_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS user_profiles_employee_type_idx ON public.user_profiles(employee_type);
CREATE INDEX IF NOT EXISTS user_profiles_division_idx ON public.user_profiles(division);
CREATE INDEX IF NOT EXISTS user_profiles_clsu_email_idx ON public.user_profiles((lower(clsu_email)));

-- 2) updated_at trigger helper
CREATE OR REPLACE FUNCTION public.set_user_profiles_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_user_profiles_updated_at ON public.user_profiles;
CREATE TRIGGER trg_user_profiles_updated_at
BEFORE UPDATE ON public.user_profiles
FOR EACH ROW
EXECUTE FUNCTION public.set_user_profiles_updated_at();

-- 3) Base backfill from users (guarantees one profile per user)
INSERT INTO public.user_profiles (
  user_id,
  clsu_email,
  phone,
  created_at,
  updated_at
)
SELECT
  u.id,
  COALESCE(NULLIF(trim(u.email), ''), 'unknown+' || u.id::text || '@local.invalid'),
  u.phone,
  COALESCE(u.created_at, now()),
  COALESCE(u.updated_at, now())
FROM public.users u
ON CONFLICT (user_id) DO UPDATE
SET
  clsu_email = EXCLUDED.clsu_email,
  phone = COALESCE(public.user_profiles.phone, EXCLUDED.phone),
  updated_at = now();

-- 4) Merge legacy academic employees where table exists
DO $$
BEGIN
  IF to_regclass('public.academic_employees') IS NOT NULL THEN
    UPDATE public.user_profiles up
    SET
      employee_type = 'academic',
      clsu_email = COALESCE(NULLIF(a.clsu_email, ''), up.clsu_email),
      clsu2_email = COALESCE(a.clsu2_email, up.clsu2_email),
      division = COALESCE(NULLIF(a.division, ''), up.division),
      phone = COALESCE(a.phone, up.phone),
      avatar_url = COALESCE(a.avatar_url, up.avatar_url),
      avatar_drive_meta = COALESCE(a.avatar_drive_meta, up.avatar_drive_meta),
      pds_url = COALESCE(a.pds_url, up.pds_url),
      pds_drive_meta = COALESCE(a.pds_drive_meta, up.pds_drive_meta),
      cv_url = COALESCE(a.cv_url, up.cv_url),
      cv_drive_meta = COALESCE(a.cv_drive_meta, up.cv_drive_meta),
      study_leave_doc_url = COALESCE(a.study_leave_doc_url, up.study_leave_doc_url),
      study_leave_drive_meta = COALESCE(a.study_leave_drive_meta, up.study_leave_drive_meta),
      faculty_workload_url = COALESCE(a.faculty_workload_url, up.faculty_workload_url),
      faculty_workload_drive_meta = COALESCE(a.faculty_workload_drive_meta, up.faculty_workload_drive_meta),
      idp_program = COALESCE(a.idp_program, up.idp_program),
      idp_school = COALESCE(a.idp_school, up.idp_school),
      idp_start_date = COALESCE(a.idp_start_date, up.idp_start_date),
      idp_end_date = COALESCE(a.idp_end_date, up.idp_end_date),
      idp_remarks = COALESCE(a.idp_remarks, up.idp_remarks),
      source_employee_table = 'academic_employees',
      source_employee_id = a.id,
      updated_at = now()
    FROM public.academic_employees a
    WHERE lower(COALESCE(a.clsu_email, '')) = lower(COALESCE(up.clsu_email, ''));
  END IF;
END $$;

-- 5) Merge legacy non-academic employees where table exists
DO $$
BEGIN
  IF to_regclass('public.non_academic_employees') IS NOT NULL THEN
    UPDATE public.user_profiles up
    SET
      employee_type = CASE WHEN up.employee_type = 'academic' THEN up.employee_type ELSE 'non_academic' END,
      clsu_email = COALESCE(NULLIF(n.clsu_email, ''), up.clsu_email),
      clsu2_email = COALESCE(n.clsu2_email, up.clsu2_email),
      division = COALESCE(NULLIF(n.division, ''), up.division),
      phone = COALESCE(n.phone, up.phone),
      avatar_url = COALESCE(n.avatar_url, up.avatar_url),
      avatar_drive_meta = COALESCE(n.avatar_drive_meta, up.avatar_drive_meta),
      pds_url = COALESCE(n.pds_url, up.pds_url),
      pds_drive_meta = COALESCE(n.pds_drive_meta, up.pds_drive_meta),
      cv_url = COALESCE(n.cv_url, up.cv_url),
      cv_drive_meta = COALESCE(n.cv_drive_meta, up.cv_drive_meta),
      study_leave_doc_url = COALESCE(n.study_leave_doc_url, up.study_leave_doc_url),
      study_leave_drive_meta = COALESCE(n.study_leave_drive_meta, up.study_leave_drive_meta),
      idp_program = COALESCE(n.idp_program, up.idp_program),
      idp_school = COALESCE(n.idp_school, up.idp_school),
      idp_start_date = COALESCE(n.idp_start_date, up.idp_start_date),
      idp_end_date = COALESCE(n.idp_end_date, up.idp_end_date),
      idp_remarks = COALESCE(n.idp_remarks, up.idp_remarks),
      source_employee_table = CASE WHEN up.source_employee_table IS NULL THEN 'non_academic_employees' ELSE up.source_employee_table END,
      source_employee_id = COALESCE(up.source_employee_id, n.id),
      updated_at = now()
    FROM public.non_academic_employees n
    WHERE lower(COALESCE(n.clsu_email, '')) = lower(COALESCE(up.clsu_email, ''));
  END IF;
END $$;

-- 6) Ensure required Phase 1 fields are not empty after merge
UPDATE public.user_profiles
SET employee_type = 'others'
WHERE employee_type IS NULL OR employee_type = '';

UPDATE public.user_profiles
SET division = 'Unassigned'
WHERE division IS NULL OR trim(division) = '';

COMMIT;

-- Optional verification queries:
-- SELECT COUNT(*) AS users_count FROM public.users;
-- SELECT COUNT(*) AS profiles_count FROM public.user_profiles;
-- SELECT employee_type, COUNT(*) FROM public.user_profiles GROUP BY employee_type ORDER BY 1;
