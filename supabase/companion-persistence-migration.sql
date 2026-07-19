-- Guest-first companion persistence.
-- Run this in the Supabase SQL editor before enabling email magic links.

create unique index if not exists users_email_unique_idx
  on public.users (lower(email))
  where email is not null;

create table if not exists public.companions (
  id text primary key,
  user_id uuid not null references public.users(id) on delete cascade,
  name text not null,
  form text not null,
  zodiac text not null,
  reference_image text not null,
  created_at timestamptz not null default now()
);

create index if not exists companions_user_id_idx
  on public.companions(user_id);

alter table public.companions enable row level security;
alter table public.users enable row level security;

-- Companion ownership is only read and written by server routes using the
-- service-role key. No anonymous browser policy is intentionally created.
