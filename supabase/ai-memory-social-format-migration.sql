-- Adds provider-neutral social export metadata to existing AI memories.

alter table public.ai_memories
  add column if not exists format text not null default 'instagramPortrait';

alter table public.ai_memories
  drop constraint if exists ai_memories_format_check;

alter table public.ai_memories
  add constraint ai_memories_format_check
  check (format in ('instagramPortrait', 'square', 'story', 'landscape'));
