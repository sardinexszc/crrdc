-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES FOR DOCUMENTS TABLE
-- ============================================================================
-- Run this SQL in your Supabase SQL Editor to restrict access to documents.
-- 
-- When you enable RLS on a table, ALL access is blocked by default.
-- These policies define who can SELECT, INSERT, UPDATE, and DELETE.
--
-- Current Setup:
-- - All authenticated users can READ documents
-- - All authenticated users can CREATE documents
-- - All authenticated users can UPDATE documents (loosened for admin workflows)
-- - All authenticated users can DELETE documents (loosened for admin workflows)
-- ============================================================================

-- Step 1: Enable RLS on the documents table (if not already enabled)
ALTER TABLE public.documents ENABLE ROW LEVEL SECURITY;

-- Step 2: Create SELECT policy
-- Allow all authenticated users to view all documents
CREATE POLICY "Allow authenticated select on documents"
  ON public.documents
  FOR SELECT
  USING (auth.role() = 'authenticated');

-- Step 3: Create INSERT policy
-- Allow all authenticated users to create documents
CREATE POLICY "Allow authenticated insert on documents"
  ON public.documents
  FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

-- Step 4: Create UPDATE policy (loosened for authenticated admins)
-- Allow all authenticated users to update any document
-- If you want to restrict to uploader only, change the USING condition to:
--   USING ((uploader_info->>'admin_id')::uuid = auth.uid())
CREATE POLICY "Allow authenticated update on documents"
  ON public.documents
  FOR UPDATE
  USING (auth.role() = 'authenticated')
  WITH CHECK (auth.role() = 'authenticated');

-- Step 5: Create DELETE policy (loosened for authenticated admins)
-- Allow all authenticated users to delete any document
-- If you want to restrict to uploader only, change the USING condition to:
--   USING ((uploader_info->>'admin_id')::uuid = auth.uid())
CREATE POLICY "Allow authenticated delete on documents"
  ON public.documents
  FOR DELETE
  USING (auth.role() = 'authenticated');

-- ============================================================================
-- VERIFICATION STEPS
-- ============================================================================
-- 1. In Supabase Dashboard, go to: Authentication > Policies
-- 2. Select the "documents" table in the left sidebar
-- 3. You should see all 5 policies listed (select, insert, update, delete)
-- 4. Refresh your Next.js app and test Document Management page
-- 5. If still blocked, check browser DevTools > Network > console for error details
-- ============================================================================
