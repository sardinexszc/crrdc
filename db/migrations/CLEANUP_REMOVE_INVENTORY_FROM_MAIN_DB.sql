-- ============================================================================
-- CLEANUP: Remove seeds and food_products from the MAIN database
-- Run this in your MAIN Supabase SQL Editor (not the inventory database)
-- Only needed if you already ran SEED_FOOD_PRODUCTS_MIGRATION.sql here
-- ============================================================================

DROP TABLE IF EXISTS public.seeds CASCADE;
DROP TABLE IF EXISTS public.food_products CASCADE;
