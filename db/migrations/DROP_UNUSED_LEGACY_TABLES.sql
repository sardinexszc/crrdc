-- ============================================================================
-- CLEANUP: Drop verified legacy tables no longer used by the application
-- Run this in your MAIN Supabase SQL Editor after confirming you do not need
-- historical data from these tables.
-- ============================================================================

BEGIN;

DROP TABLE IF EXISTS public.order_items CASCADE;
DROP TABLE IF EXISTS public.user_settings CASCADE;
DROP TABLE IF EXISTS public.team_members CASCADE;

COMMIT;