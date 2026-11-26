begin;

-- The owner's saved work. One row per kind, replaced whole, with a revision so a stale device cannot overwrite a newer one.
-- 'device-key' holds the key that encrypts unsent changes kept on the owner's devices.
create table public.owner_record (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  key text not null check (key in ('applications', 'bookmarks', 'ielts', 'device-key')),
  record jsonb not null check (jsonb_typeof(record) = 'object' and octet_length(record::text) <= 4194304),
  revision integer not null default 1 check (revision > 0),
  primary key (user_id, key)
);
alter table public.owner_record enable row level security;
revoke all on public.owner_record from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.owner_record to authenticated;
create policy owner_only on public.owner_record for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_owner()))
  with check (user_id = (select auth.uid()) and (select public.is_owner()));

commit;
