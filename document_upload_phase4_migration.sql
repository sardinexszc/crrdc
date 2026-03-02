-- Phase 4: Dedicated document root folder settings
-- Safe to run multiple times

ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS drive_documents_root_folder_id text,
  ADD COLUMN IF NOT EXISTS drive_documents_root_folder_name text;
