-- Applied to production on 2026-11-29.
-- app_settings holds the shared Google Drive OAuth tokens. It had RLS disabled,
-- so the public anon key could read them. Enable RLS with no policies: only the
-- service-role client (utils/google/drive.ts) can read or write it.
alter table public.app_settings enable row level security;
