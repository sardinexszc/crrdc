-- Notifications table and policies (auto-expire after 60 days via cron)

CREATE TABLE IF NOT EXISTS public.notifications (
  id uuid NOT NULL DEFAULT uuid_generate_v4(),
  title text NOT NULL,
  message text NOT NULL,
  type text DEFAULT 'general',
  actor_email text,
  target_type text,
  target_id text,
  read_at timestamp with time zone,
  created_at timestamp with time zone DEFAULT now(),
  CONSTRAINT notifications_pkey PRIMARY KEY (id)
);

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Notifications read" ON public.notifications;
CREATE POLICY "Notifications read"
  ON public.notifications FOR SELECT
  USING (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Notifications insert" ON public.notifications;
CREATE POLICY "Notifications insert"
  ON public.notifications FOR INSERT
  WITH CHECK (auth.role() = 'authenticated');

DROP POLICY IF EXISTS "Notifications update" ON public.notifications;
CREATE POLICY "Notifications update"
  ON public.notifications FOR UPDATE
  USING (auth.role() = 'authenticated');

-- Auto-expire notifications after 60 days (requires pg_cron enabled in Supabase)
-- In Supabase SQL Editor, enable extension if needed:
-- create extension if not exists pg_cron;
--
-- Then schedule cleanup:
-- select cron.schedule(
--   'cleanup_notifications',
--   '0 3 * * *',
--   $$delete from public.notifications where created_at < now() - interval '60 days'$$
-- );
