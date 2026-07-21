-- One AI generation, with a public derivative and private HD original.

alter table public.ai_memories
  add column if not exists preview_image_url text,
  add column if not exists hd_image_url text;

-- Existing result URLs are treated as originals and converted to previews
-- lazily by the memory API on first access.
update public.ai_memories
set hd_image_url = result_image_url
where status = 'completed'
  and hd_image_url is null
  and result_image_url is not null;

insert into storage.buckets (id, name, public)
values
  ('memory-inputs', 'memory-inputs', false),
  ('memory-originals', 'memory-originals', false),
  ('memory-previews', 'memory-previews', true)
on conflict (id) do update set public = excluded.public;
