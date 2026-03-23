-- Phase 1: Document module Drive upload support (backward compatible)

ALTER TABLE public.app_settings
  ADD COLUMN IF NOT EXISTS drive_documents_folder_id text;

ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS file_links jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS drive_files_meta jsonb DEFAULT '[]'::jsonb;
