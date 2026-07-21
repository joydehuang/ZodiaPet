-- Limits the temporary early-explorer AI Memory launch to a fixed number of
-- unique memory IDs. The advisory lock makes the final slot atomic.

create table if not exists public.memory_generation_slots (
  id bigserial primary key,
  memory_id uuid not null unique references public.ai_memories(id) on delete cascade,
  claimed_at timestamptz not null default now()
);

create or replace function public.claim_memory_generation_slot(
  p_memory_id uuid,
  p_limit integer
)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  existing_slot bigint;
  claimed_count integer;
  new_slot bigint;
begin
  perform pg_advisory_xact_lock(hashtext('zodiapet-memory-generation-quota'));

  select id into existing_slot
  from public.memory_generation_slots
  where memory_id = p_memory_id;

  if existing_slot is not null then
    return existing_slot;
  end if;

  select count(*) into claimed_count
  from public.memory_generation_slots;

  if claimed_count >= p_limit then
    return null;
  end if;

  insert into public.memory_generation_slots (memory_id)
  values (p_memory_id)
  returning id into new_slot;

  return new_slot;
end;
$$;

revoke all on function public.claim_memory_generation_slot(uuid, integer)
  from public, anon, authenticated;
grant execute on function public.claim_memory_generation_slot(uuid, integer)
  to service_role;
