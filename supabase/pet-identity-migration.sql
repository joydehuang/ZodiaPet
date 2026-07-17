create table if not exists pet_identities (
  pet_id text primary key,
  name text not null,
  species text not null,
  appearance jsonb not null,
  personality text[] not null,
  reference_image text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table ai_memories
add column if not exists generation_source_url text;

insert into storage.buckets (id, name, public)
values ('pet-references', 'pet-references', false)
on conflict (id) do nothing;
