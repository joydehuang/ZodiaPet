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
  scene text not null,
  user_photo_url text not null,
  generation_source_url text,
  prompt text not null,
  pet_snapshot jsonb not null default '{}'::jsonb,
  status text not null default 'created' check (status in ('created','generating','completed','failed')),
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','paid')),
  result_image_url text,
  error_message text,
  created_at timestamptz default now()
);
create index ai_memories_pet_id_idx on ai_memories(pet_id);
create index ai_memories_status_idx on ai_memories(status);

insert into storage.buckets (id, name, public)
values ('pet-references', 'pet-references', false)
on conflict (id) do nothing;

alter table companions enable row level security;
alter table users enable row level security;
