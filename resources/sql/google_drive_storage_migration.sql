-- Google Drive storage settings and metadata columns

CREATE TABLE IF NOT EXISTS public.app_settings (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  settings_key text NOT NULL UNIQUE,
  drive_root_folder_id text,
  drive_root_folder_name text,
  drive_avatars_folder_id text,
  drive_pds_folder_id text,
  drive_cv_folder_id text,
  drive_study_leave_folder_id text,
  drive_workload_folder_id text,
  drive_token_email text,
  drive_refresh_token text,
  drive_access_token text,
  drive_token_expires_at bigint,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT app_settings_pkey PRIMARY KEY (id)
);

ALTER TABLE public.academic_employees
  ADD COLUMN IF NOT EXISTS avatar_drive_meta jsonb,
  ADD COLUMN IF NOT EXISTS pds_drive_meta jsonb,
  ADD COLUMN IF NOT EXISTS cv_drive_meta jsonb,
  ADD COLUMN IF NOT EXISTS study_leave_drive_meta jsonb,
  ADD COLUMN IF NOT EXISTS faculty_workload_drive_meta jsonb;

ALTER TABLE public.non_academic_employees
  ADD COLUMN IF NOT EXISTS avatar_drive_meta jsonb,
  ADD COLUMN IF NOT EXISTS pds_drive_meta jsonb,
  ADD COLUMN IF NOT EXISTS cv_drive_meta jsonb,
  ADD COLUMN IF NOT EXISTS study_leave_drive_meta jsonb;
