-- Adds separate video purchase entitlement so image and video can be bought independently.

alter table public.ai_memories
  add column if not exists video_unlocked_at timestamptz;

alter table public.ai_memories
  drop constraint if exists ai_memories_purchase_option_check;

alter table public.ai_memories
  add constraint ai_memories_purchase_option_check
  check (
    purchase_option in (
      'socialShare',
      'foreverDownload',
      'videoDownload',
      'videoSocialShare'
    )
  );
