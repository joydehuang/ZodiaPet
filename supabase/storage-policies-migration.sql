-- ZodiaPet Storage policies
-- Run this migration in the Supabase SQL Editor for an existing project.
-- The service role is used only by Next.js server routes and must never be
-- exposed to browser code.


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

