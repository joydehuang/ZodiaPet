-- C1: close public Data API access on companion and memory tables.
-- Already applied on the live Supabase project. Safe to re-run.
--
-- The Next.js server uses the service-role key, which bypasses RLS.
-- Enabling RLS without policies denies the anon and authenticated roles.
-- Do not add a permissive policy for these tables.

alter table public.ai_memories enable row level security;
alter table public.pet_identities enable row level security;
alter table public.memory_feedback enable row level security;
alter table public.memory_generation_slots enable row level security;
alter table public.pets enable row level security;
