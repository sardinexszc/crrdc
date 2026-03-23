-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES FOR PROJECTS TABLE
-- ============================================================================
-- Run this SQL in your Supabase SQL Editor to restrict access to projects.
-- 
-- When you enable RLS on a table, ALL access is blocked by default.
-- These policies define who can SELECT, INSERT, UPDATE, and DELETE.
--
-- Current Setup:
-- - All authenticated users can READ projects
-- - All authenticated users can CREATE projects
-- - All authenticated users can UPDATE projects (loosened for admin workflows)
-- - All authenticated users can DELETE projects (loosened for admin workflows)
-- ============================================================================

-- Step 1: Enable RLS on the projects table (if not already enabled)
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;

-- Step 2: Create SELECT policy
-- Allow all authenticated users to view all projects
CREATE POLICY "Allow authenticated select on projects"
  ON public.projects
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Step 3: Create INSERT policy
-- Allow all authenticated users to create projects
CREATE POLICY "Allow authenticated insert on projects"
  ON public.projects
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Step 4: Create UPDATE policy (loosened for authenticated admins)
-- Allow all authenticated users to update any project
CREATE POLICY "Allow authenticated update on projects"
  ON public.projects
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Step 5: Create DELETE policy (loosened for authenticated admins)
-- Allow all authenticated users to delete any project
CREATE POLICY "Allow authenticated delete on projects"
  ON public.projects
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- VERIFICATION STEPS
-- ============================================================================
-- 1. In Supabase Dashboard, go to: Authentication > Policies
-- 2. Select the "projects" table in the left sidebar
-- 3. You should see all 4 policies listed (select, insert, update, delete)
-- 4. Refresh your Next.js app and test Project Management page
-- 5. If still blocked, check browser DevTools > Network > console for error details
-- ============================================================================
