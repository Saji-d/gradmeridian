begin;

-- Exactly one owner. An operator inserts the row by hand; no API role can read or change it.
create schema owner_private;
revoke all on schema owner_private from public, anon, authenticated, service_role;
create table owner_private.owner (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users on delete cascade
);
alter table owner_private.owner enable row level security;
revoke all on owner_private.owner from public, anon, authenticated, service_role;

-- Answers only about the caller, so one account learns nothing about another.
create function public.is_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from owner_private.owner where user_id = (select auth.uid()));
$$;
revoke all on function public.is_owner() from public, anon, authenticated, service_role;
grant execute on function public.is_owner() to authenticated;

create table public.owner_profile (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  record jsonb not null check (jsonb_typeof(record) = 'object' and octet_length(record::text) <= 2097152)
);
alter table public.owner_profile enable row level security;
revoke all on public.owner_profile from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.owner_profile to authenticated;
create policy owner_only on public.owner_profile for all to authenticated
  using (user_id = (select auth.uid()) and (select public.is_owner()))
  with check (user_id = (select auth.uid()) and (select public.is_owner()));

commit;
