create table users (id uuid primary key default gen_random_uuid(), email text, nickname text, birthday date, zodiac_sign text, chinese_zodiac text, personality_type text, created_at timestamptz default now());
create unique index users_email_unique_idx on users (lower(email)) where email is not null;
create table companions (id text primary key, user_id uuid not null references users(id) on delete cascade, name text not null, form text not null, zodiac text not null, reference_image text not null, created_at timestamptz default now());
create index companions_user_id_idx on companions(user_id);
create table pets (id uuid primary key default gen_random_uuid(), user_id uuid references users(id) on delete cascade, pet_name text not null, pet_species text not null, pet_description text, pet_personality text[], pet_skill text, pet_level integer default 1, pet_image text, element text, spirit_type text, rarity text default 'Common', destiny_number integer, appearance_config jsonb default '{}'::jsonb, awakening_date timestamptz default now(), bond_level integer default 1, growth_stage text default 'Awakened', created_at timestamptz default now());

create table pet_identities (
  pet_id text primary key,
  name text not null,
  species text not null,
  appearance jsonb not null,
  personality text[] not null,
  reference_image text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table ai_memories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  pet_id text not null,
  pet_name text not null,
  media_type text not null default 'photo' check (media_type in ('photo','video')),
  scene text not null,
  format text not null default 'instagramPortrait' check (format in ('instagramPortrait','square','story','landscape')),
  user_photo_url text not null,
  generation_source_url text,
  prompt text not null,
  pet_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'created' check (status in ('created','generating','completed','failed')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid')),
  free_unlocked_at timestamptz,
  unlock_method text check (unlock_method in ('early_reward')),
  purchase_option text check (purchase_option in ('socialShare','foreverDownload','videoDownload','videoSocialShare')),
  referral_context jsonb,
  share_count integer not null default 0,
  last_shared_at timestamptz,
  result_image_url text,
  preview_image_url text,
  hd_image_url text,
  video_status text check (video_status in ('queued','running','succeeded','failed')),
  video_task_id text,
  video_url text,
  video_error_message text,
  video_unlocked_at timestamptz,
  error_message text,
  created_at timestamptz default now()
);
create index ai_memories_pet_id_idx on ai_memories(pet_id);
create index ai_memories_status_idx on ai_memories(status);
create index ai_memories_user_id_created_at_idx
  on ai_memories(user_id, created_at desc)
  where user_id is not null;
create index ai_memories_video_task_id_idx on ai_memories(video_task_id)
where video_task_id is not null;

create table memory_feedback (
  id uuid primary key default gen_random_uuid(),
  memory_id uuid not null references ai_memories(id) on delete cascade,
  choice text not null check (choice in ('more_adventures','new_companions','pet_accessories','ai_videos')),
  created_at timestamptz not null default now()
);
create index memory_feedback_memory_id_idx on memory_feedback(memory_id);

create table memory_generation_slots (
  id bigserial primary key,
  memory_id uuid not null unique references ai_memories(id) on delete cascade,
  claimed_at timestamptz not null default now()
);

create or replace function claim_memory_generation_slot(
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
  select id into existing_slot from memory_generation_slots where memory_id = p_memory_id;
  if existing_slot is not null then return existing_slot; end if;
  select count(*) into claimed_count from memory_generation_slots;
  if claimed_count >= p_limit then return null; end if;
  insert into memory_generation_slots (memory_id) values (p_memory_id) returning id into new_slot;
  return new_slot;
end;
$$;

insert into storage.buckets (id, name, public)
values ('pet-references', 'pet-references', false)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values
  ('memory-inputs', 'memory-inputs', false),
  ('memory-originals', 'memory-originals', false),
  ('memory-previews', 'memory-previews', true),
  ('memory-videos', 'memory-videos', true)
on conflict (id) do update set public = excluded.public;

alter table companions enable row level security;
alter table users enable row level security;
alter table pets enable row level security;
alter table pet_identities enable row level security;
alter table ai_memories enable row level security;
alter table memory_feedback enable row level security;
alter table memory_generation_slots enable row level security;


-- Storage access is intentionally split between trusted server writes and
-- public preview reads. Never expose SUPABASE_SERVICE_ROLE_KEY to the browser.
drop policy if exists "ZodiaPet server inserts private assets" on storage.objects;
create policy "ZodiaPet server inserts private assets"
on storage.objects
for insert
to service_role
with check (
  bucket_id in ('pet-references', 'memory-inputs', 'memory-originals')
);

drop policy if exists "ZodiaPet server reads private assets" on storage.objects;
create policy "ZodiaPet server reads private assets"
on storage.objects
for select
to service_role
using (
  bucket_id in ('pet-references', 'memory-inputs', 'memory-originals')
);

drop policy if exists "ZodiaPet server inserts memory previews" on storage.objects;
create policy "ZodiaPet server inserts memory previews"
on storage.objects
for insert
to service_role
with check (bucket_id = 'memory-previews');

drop policy if exists "ZodiaPet public reads memory previews" on storage.objects;
create policy "ZodiaPet public reads memory previews"
on storage.objects
for select
to public
using (bucket_id = 'memory-previews');

create policy "ZodiaPet server inserts memory videos"
on storage.objects
for insert
to service_role
with check (bucket_id = 'memory-videos');

create policy "ZodiaPet public reads memory videos"
on storage.objects
for select
to public
using (bucket_id = 'memory-videos');
