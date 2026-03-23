-- Phase 2: Document module schema alignment (remove in/out semantics)
-- Safe to run multiple times

-- 1) Ensure target columns exist or are created via rename
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'documents' AND column_name = 'document_type'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'documents' AND column_name = 'document_label'
  ) THEN
    ALTER TABLE public.documents RENAME COLUMN document_type TO document_label;
  END IF;

  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'documents' AND column_name = 'category'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'documents' AND column_name = 'document_category'
  ) THEN
    ALTER TABLE public.documents RENAME COLUMN category TO document_category;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'documents' AND column_name = 'document_label'
  ) THEN
    ALTER TABLE public.documents ADD COLUMN document_label text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'documents' AND column_name = 'document_category'
  ) THEN
    ALTER TABLE public.documents ADD COLUMN document_category text;
  END IF;
END $$;

-- 2) Backfill from potential legacy in/out columns if they exist
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='incoming_document_type') THEN
    EXECUTE 'UPDATE public.documents SET document_label = COALESCE(document_label, incoming_document_type) WHERE incoming_document_type IS NOT NULL';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='outgoing_document_type') THEN
    EXECUTE 'UPDATE public.documents SET document_label = COALESCE(document_label, outgoing_document_type) WHERE outgoing_document_type IS NOT NULL';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='in_document_type') THEN
    EXECUTE 'UPDATE public.documents SET document_label = COALESCE(document_label, in_document_type) WHERE in_document_type IS NOT NULL';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='out_document_type') THEN
    EXECUTE 'UPDATE public.documents SET document_label = COALESCE(document_label, out_document_type) WHERE out_document_type IS NOT NULL';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='incoming_category') THEN
    EXECUTE 'UPDATE public.documents SET document_category = COALESCE(document_category, incoming_category) WHERE incoming_category IS NOT NULL';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='outgoing_category') THEN
    EXECUTE 'UPDATE public.documents SET document_category = COALESCE(document_category, outgoing_category) WHERE outgoing_category IS NOT NULL';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='in_category') THEN
    EXECUTE 'UPDATE public.documents SET document_category = COALESCE(document_category, in_category) WHERE in_category IS NOT NULL';
  END IF;

  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='documents' AND column_name='out_category') THEN
    EXECUTE 'UPDATE public.documents SET document_category = COALESCE(document_category, out_category) WHERE out_category IS NOT NULL';
  END IF;
END $$;

-- 3) Enforce defaults for nulls after backfill
UPDATE public.documents
SET
  document_label = COALESCE(NULLIF(TRIM(document_label), ''), 'General'),
  document_category = COALESCE(NULLIF(TRIM(document_category), ''), 'Uncategorized')
WHERE document_label IS NULL
   OR document_category IS NULL
   OR TRIM(document_label) = ''
   OR TRIM(document_category) = '';

ALTER TABLE public.documents
  ALTER COLUMN document_label SET NOT NULL,
  ALTER COLUMN document_category SET NOT NULL;

-- 4) Remove obsolete in/out columns (if they exist)
ALTER TABLE public.documents DROP COLUMN IF EXISTS incoming_document_type;
ALTER TABLE public.documents DROP COLUMN IF EXISTS outgoing_document_type;
ALTER TABLE public.documents DROP COLUMN IF EXISTS in_document_type;
ALTER TABLE public.documents DROP COLUMN IF EXISTS out_document_type;
ALTER TABLE public.documents DROP COLUMN IF EXISTS incoming_category;
ALTER TABLE public.documents DROP COLUMN IF EXISTS outgoing_category;
ALTER TABLE public.documents DROP COLUMN IF EXISTS in_category;
ALTER TABLE public.documents DROP COLUMN IF EXISTS out_category;

-- 5) Recreate category index on the new aligned column name
DROP INDEX IF EXISTS public.documents_category_idx;
DROP INDEX IF EXISTS public.documents_document_category_idx;
CREATE INDEX IF NOT EXISTS documents_document_category_idx ON public.documents(document_category);
