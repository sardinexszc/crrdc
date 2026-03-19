-- Content editorial status workflow support
-- Run this once in Supabase SQL editor before using status tracking in Content Management.

create table if not exists public.content_editorial_status (
  section_key text primary key,
  status text not null default 'draft',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_editorial_status_section_key_check
    check (section_key in ('hero', 'about', 'activities', 'contact', 'mission', 'cta', 'impact')),
  constraint content_editorial_status_value_check
    check (status in ('draft', 'in_review', 'approved', 'published'))
);

create index if not exists idx_content_editorial_status_status
  on public.content_editorial_status(status);
