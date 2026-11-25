create table public.academic_catalog (
  singleton boolean primary key default true check (singleton),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  constraint academic_rankings_link_only check (not jsonb_path_exists(
    payload, '$.universities[*].rankings[*] ? (@.rank != null || @.license != "link-only")'
  ))
);
alter table public.academic_catalog enable row level security;
revoke all on public.academic_catalog from public, anon, authenticated, service_role;
grant select on public.academic_catalog to anon, authenticated;
create policy catalog_read on public.academic_catalog for select to anon, authenticated using (true);

create function public.read_academic_catalog() returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select payload from public.academic_catalog where singleton
$$;
revoke all on function public.read_academic_catalog() from public, anon, authenticated, service_role;
grant execute on function public.read_academic_catalog() to anon, authenticated;

create function public.import_academic_catalog(payload jsonb) returns jsonb
language plpgsql security definer set search_path = ''
as $$
begin
  if jsonb_typeof(payload->'universities') is distinct from 'array'
    or jsonb_typeof(payload->'programs') is distinct from 'array'
    or jsonb_array_length(payload->'universities') = 0
    or jsonb_array_length(payload->'programs') = 0 then
    raise exception 'Academic publication requires both registries';
  end if;

  insert into public.academic_catalog as catalogue (payload) values (payload)
  on conflict (singleton) do update set payload = excluded.payload
  where catalogue.payload is distinct from excluded.payload;

  return jsonb_build_object('universities', jsonb_array_length(payload->'universities'),
    'programs', jsonb_array_length(payload->'programs'));
end
$$;
revoke all on function public.import_academic_catalog(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.import_academic_catalog(jsonb) to service_role;
