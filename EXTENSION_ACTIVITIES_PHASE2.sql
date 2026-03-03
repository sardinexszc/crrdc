-- Extension activities phase 2
-- Adds featured flag and tags for richer public browsing.

alter table public.extension_activities
  add column if not exists is_featured boolean not null default false;

alter table public.extension_activities
  add column if not exists tags text[] not null default '{}';

create index if not exists idx_extension_activities_featured
  on public.extension_activities(is_featured, editorial_status, is_active, activity_date desc);
