alter table public.ai_memories
  add column if not exists video_status text,
  add column if not exists video_task_id text,
  add column if not exists video_url text,
  add column if not exists video_error_message text;

alter table public.ai_memories
  drop constraint if exists ai_memories_video_status_check;

alter table public.ai_memories
  add constraint ai_memories_video_status_check
  check (video_status in ('queued', 'running', 'succeeded', 'failed'));

create index if not exists ai_memories_video_task_id_idx
  on public.ai_memories(video_task_id)
  where video_task_id is not null;

insert into storage.buckets (id, name, public)
values ('memory-videos', 'memory-videos', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "ZodiaPet server inserts memory videos" on storage.objects;
create policy "ZodiaPet server inserts memory videos"
on storage.objects
for insert
to service_role
with check (bucket_id = 'memory-videos');

drop policy if exists "ZodiaPet public reads memory videos" on storage.objects;
create policy "ZodiaPet public reads memory videos"
on storage.objects
for select
to public
using (bucket_id = 'memory-videos');
