-- Phase 3: Document taxonomy + metadata enhancement
-- Safe to run multiple times

ALTER TABLE public.documents
  ADD COLUMN IF NOT EXISTS document_date date,
  ADD COLUMN IF NOT EXISTS confidentiality_level text DEFAULT 'internal';

-- Backfill for existing rows
UPDATE public.documents
SET
  document_date = COALESCE(document_date, created_at::date),
  confidentiality_level = COALESCE(NULLIF(TRIM(confidentiality_level), ''), 'internal')
WHERE document_date IS NULL
   OR confidentiality_level IS NULL
   OR TRIM(confidentiality_level) = '';

ALTER TABLE public.documents
  ALTER COLUMN confidentiality_level SET DEFAULT 'internal',
  ALTER COLUMN confidentiality_level SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'documents_confidentiality_level_check'
  ) THEN
    ALTER TABLE public.documents
      ADD CONSTRAINT documents_confidentiality_level_check
      CHECK (confidentiality_level IN ('public', 'internal', 'confidential', 'restricted'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS documents_document_date_idx ON public.documents(document_date);
CREATE INDEX IF NOT EXISTS documents_confidentiality_level_idx ON public.documents(confidentiality_level);
