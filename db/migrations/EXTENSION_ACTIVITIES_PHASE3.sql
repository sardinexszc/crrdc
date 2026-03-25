-- Extension activities phase 3
-- Adds analytics event tracking for public extension activity interactions.

create table if not exists public.extension_activity_events (
  id uuid primary key default gen_random_uuid(),
  activity_id uuid references public.extension_activities(id) on delete set null,
  event_type text not null,
  category text,
  filter_year text,
  filter_month text,
  session_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint extension_activity_events_type_check
    check (event_type in ('page_view', 'filter_change', 'cta_click', 'featured_cta_click'))
);

create index if not exists idx_extension_activity_events_created_at
  on public.extension_activity_events(created_at desc);

create index if not exists idx_extension_activity_events_type
  on public.extension_activity_events(event_type, created_at desc);

create index if not exists idx_extension_activity_events_activity
  on public.extension_activity_events(activity_id, created_at desc);
