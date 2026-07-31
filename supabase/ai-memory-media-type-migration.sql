-- Persists the user's pre-generation Photo or Video choice.

alter table public.ai_memories
  add column if not exists media_type text not null default 'photo';

alter table public.ai_memories
  drop constraint if exists ai_memories_media_type_check;

alter table public.ai_memories
  add constraint ai_memories_media_type_check
  check (media_type in ('photo', 'video'));
