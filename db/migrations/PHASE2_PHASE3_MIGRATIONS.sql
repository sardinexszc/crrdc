-- =============================================================
-- PHASE 2 & PHASE 3 MIGRATION
-- Run this in Supabase Dashboard → SQL Editor
-- =============================================================

-- ---------------------------------------------------------------
-- PHASE 2: content_versions
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.content_versions (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  section character varying NOT NULL,            -- 'hero','about','mission','impact','activities','cta','contact'
  snapshot jsonb NOT NULL,                        -- full JSON snapshot of the section row
  saved_by uuid,                                  -- FK to users
  saved_by_email character varying,
  label character varying,                        -- optional human label
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT content_versions_pkey PRIMARY KEY (id),
  CONSTRAINT content_versions_saved_by_fkey FOREIGN KEY (saved_by) REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS content_versions_section_idx ON public.content_versions(section);

-- Scheduled-publish queue
ALTER TABLE public.content_editorial_status
  ADD COLUMN IF NOT EXISTS scheduled_publish_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS scheduled_by uuid,
  ADD COLUMN IF NOT EXISTS scheduled_by_email character varying;

-- ---------------------------------------------------------------
-- PHASE 2: project_milestones
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_milestones (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  project_id uuid NOT NULL,
  title character varying NOT NULL,
  description text,
  due_date date,
  completed_at timestamp with time zone,
  status character varying DEFAULT 'pending',      -- 'pending','in_progress','completed','skipped'
  created_by uuid,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT project_milestones_pkey PRIMARY KEY (id),
  CONSTRAINT project_milestones_project_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE,
  CONSTRAINT project_milestones_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS project_milestones_project_idx ON public.project_milestones(project_id);

-- ---------------------------------------------------------------
-- PHASE 2: project_approvals
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_approvals (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  project_id uuid NOT NULL,
  stage character varying NOT NULL,               -- e.g. 'proposal','review','approved','rejected'
  approved_by uuid,
  approved_by_email character varying,
  notes text,
  approved_at timestamp with time zone DEFAULT now(),
  CONSTRAINT project_approvals_pkey PRIMARY KEY (id),
  CONSTRAINT project_approvals_project_fkey FOREIGN KEY (project_id) REFERENCES public.projects(id) ON DELETE CASCADE,
  CONSTRAINT project_approvals_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES public.users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS project_approvals_project_idx ON public.project_approvals(project_id);

-- ---------------------------------------------------------------
-- PHASE 2: employee_document_expiry
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.employee_document_expiry (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  employee_id uuid NOT NULL,
  employee_type character varying NOT NULL,        -- 'academic' | 'non_academic'
  document_type character varying NOT NULL,        -- 'pds','cv','study_leave','workload','other'
  expiry_date date NOT NULL,
  alert_days_before integer DEFAULT 30,
  notes text,
  is_dismissed boolean DEFAULT false,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT employee_document_expiry_pkey PRIMARY KEY (id)
);

CREATE INDEX IF NOT EXISTS emp_doc_expiry_employee_idx ON public.employee_document_expiry(employee_id);
CREATE INDEX IF NOT EXISTS emp_doc_expiry_date_idx ON public.employee_document_expiry(expiry_date);

-- ---------------------------------------------------------------
-- PHASE 2: service_availability
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_availability (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  service_id uuid NOT NULL,
  day_of_week integer[],                           -- 0=Sun … 6=Sat; NULL = all days
  start_time time,
  end_time time,
  is_available boolean DEFAULT true,
  unavailable_reason text,
  effective_from date,
  effective_until date,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  CONSTRAINT service_availability_pkey PRIMARY KEY (id),
  CONSTRAINT service_availability_service_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS service_availability_service_idx ON public.service_availability(service_id);

-- ---------------------------------------------------------------
-- PHASE 2: service_link_checks
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_link_checks (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  service_id uuid NOT NULL,
  url text NOT NULL,
  http_status integer,
  is_healthy boolean,
  checked_at timestamp with time zone DEFAULT now(),
  error_message text,
  CONSTRAINT service_link_checks_pkey PRIMARY KEY (id),
  CONSTRAINT service_link_checks_service_fkey FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS service_link_checks_service_idx ON public.service_link_checks(service_id);
CREATE INDEX IF NOT EXISTS service_link_checks_checked_idx ON public.service_link_checks(checked_at DESC);

-- ---------------------------------------------------------------
-- PHASE 2: extension_activity_attendance
-- ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.extension_activity_attendance (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  activity_id uuid NOT NULL,
  participant_name character varying NOT NULL,
  participant_email character varying,
  participant_organization character varying,
  attended_at date,
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT extension_activity_attendance_pkey PRIMARY KEY (id),
  CONSTRAINT extension_activity_attendance_activity_fkey FOREIGN KEY (activity_id) REFERENCES public.extension_activities(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS ext_attendance_activity_idx ON public.extension_activity_attendance(activity_id);

-- Outcomes column on extension_activities
ALTER TABLE public.extension_activities
  ADD COLUMN IF NOT EXISTS outcomes text,
  ADD COLUMN IF NOT EXISTS outcome_beneficiaries integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS outcome_notes text;

-- ---------------------------------------------------------------
-- PHASE 3: extend activity_logs (add actor_email + metadata)
-- ---------------------------------------------------------------
ALTER TABLE public.activity_logs
  ADD COLUMN IF NOT EXISTS actor_email character varying,
  ADD COLUMN IF NOT EXISTS module character varying,
  ADD COLUMN IF NOT EXISTS old_value jsonb,
  ADD COLUMN IF NOT EXISTS new_value jsonb;

CREATE INDEX IF NOT EXISTS activity_logs_module_idx ON public.activity_logs(module);
CREATE INDEX IF NOT EXISTS activity_logs_created_idx ON public.activity_logs(created_at DESC);

-- ---------------------------------------------------------------
-- RLS: enable on new tables (permissive — authenticated read/write)
-- ---------------------------------------------------------------
ALTER TABLE public.content_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.employee_document_expiry ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_link_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extension_activity_attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated_all_content_versions" ON public.content_versions
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all_project_milestones" ON public.project_milestones
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all_project_approvals" ON public.project_approvals
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all_emp_doc_expiry" ON public.employee_document_expiry
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all_service_availability" ON public.service_availability
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all_service_link_checks" ON public.service_link_checks
  FOR ALL TO authenticated USING (true) WITH CHECK (true);

CREATE POLICY "authenticated_all_ext_attendance" ON public.extension_activity_attendance
  FOR ALL TO authenticated USING (true) WITH CHECK (true);
