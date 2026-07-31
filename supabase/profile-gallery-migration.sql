-- Supports device-local anonymous ownership now and account migration later.
-- Existing users.id and ai_memories.user_id already provide the ownership link.

create index if not exists ai_memories_user_id_created_at_idx
  on public.ai_memories(user_id, created_at desc)
  where user_id is not null;
