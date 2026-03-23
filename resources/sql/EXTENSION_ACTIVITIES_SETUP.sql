-- Extension activities module setup
-- Run this once in Supabase SQL editor.

create table if not exists public.extension_activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  image_url text,
  activity_date date not null default current_date,
  location text,
  partner text,
  category text not null default 'community outreach',
  cta_link text,
  editorial_status text not null default 'draft',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint extension_activities_editorial_status_check
    check (editorial_status in ('draft', 'in_review', 'approved', 'published'))
);

create index if not exists idx_extension_activities_public
  on public.extension_activities(editorial_status, is_active, activity_date desc, created_at desc);

create index if not exists idx_extension_activities_category
  on public.extension_activities(category);
