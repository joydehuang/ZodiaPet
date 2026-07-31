-- Prepares two memory products plus future attribution/share analytics.

alter table public.ai_memories
  add column if not exists purchase_option text,
  add column if not exists referral_context jsonb,
  add column if not exists share_count integer not null default 0,
  add column if not exists last_shared_at timestamptz,
  add column if not exists free_unlocked_at timestamptz,
  add column if not exists unlock_method text;

alter table public.ai_memories
  drop constraint if exists ai_memories_purchase_option_check;

alter table public.ai_memories
  add constraint ai_memories_purchase_option_check
  check (purchase_option in ('socialShare', 'foreverDownload', 'videoDownload', 'videoSocialShare'));

alter table public.ai_memories
  drop constraint if exists ai_memories_unlock_method_check;

alter table public.ai_memories
  add constraint ai_memories_unlock_method_check
  check (unlock_method in ('early_reward'));

create table if not exists public.memory_feedback (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references public.ai_memories(id) on delete cascade,
  choice text not null check (choice in ('more_adventures','new_companions','pet_accessories','ai_videos')),
  created_at timestamptz not null default now()
);

create index if not exists memory_feedback_memory_id_idx
  on public.memory_feedback(memory_id);
