-- Request log used to rate-limit the magic-link endpoint (per email and per IP).
-- Server-only: RLS on with no policies, so only the service role can use it.
create table if not exists public.auth_rate_limits (
  id bigint generated always as identity primary key,
  bucket text not null,
  created_at timestamptz not null default now()
);

create index if not exists auth_rate_limits_bucket_created_idx
  on public.auth_rate_limits (bucket, created_at desc);

alter table public.auth_rate_limits enable row level security;
revoke all on public.auth_rate_limits from anon, authenticated;
