begin;

insert into auth.users (id) values
  ('00000000-0000-0000-0000-000000000001'),
  ('00000000-0000-0000-0000-000000000002');
insert into public.scholarship_providers (name, provider_type)
  values ('Fixture Provider', 'fixture');
insert into public.scholarships (slug, provider_id, name, official_url)
  select 'fixture', id, 'Fixture Scholarship', 'https://example.org'
  from public.scholarship_providers where name = 'Fixture Provider';
insert into public.scholarship_cycles (scholarship_id, label, verification_status)
  select scholarships.id, label, 'officially_sourced'
  from public.scholarships cross join (values ('Cycle A'), ('Cycle B')) as cycles(label)
  where scholarships.slug = 'fixture';

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000002', true);
insert into public.profiles (user_id) values (auth.uid());
insert into public.bookmarks (user_id, scholarship_id)
  select auth.uid(), id from public.scholarships where slug = 'fixture';

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000001', true);
insert into public.profiles (user_id) values (auth.uid());
insert into public.bookmarks (user_id, scholarship_id)
  select auth.uid(), id from public.scholarships where slug = 'fixture';
do $$
begin
  if (select count(*) from public.profiles) <> 1
      or exists (select from public.profiles where user_id <> auth.uid())
      or (select count(*) from public.bookmarks) <> 1
      or exists (select from public.bookmarks where user_id <> auth.uid()) then
    raise exception 'Owner isolation failed';
  end if;
  update public.profiles set preferences = '{"fixture":true}' where user_id <> auth.uid();
  if found then raise exception 'Cross-owner update succeeded'; end if;
  delete from public.bookmarks where user_id <> auth.uid();
  if found then raise exception 'Cross-owner delete succeeded'; end if;
  begin
    update public.profiles set user_id = '00000000-0000-0000-0000-000000000002'
      where user_id = auth.uid();
    raise exception 'Changing ownership succeeded';
  exception when insufficient_privilege then null;
  end;
end $$;

set local role anon;
do $$
begin
  if (select count(*) from public.scholarship_cycles c join public.scholarships s
      on s.id = c.scholarship_id where s.slug = 'fixture') <> 2 then
    raise exception 'Public catalog or cycle history unavailable';
  end if;
  if has_table_privilege('public.profiles', 'SELECT')
      or has_table_privilege('public.bookmarks', 'SELECT')
      or has_table_privilege('public.scholarships', 'INSERT')
      or has_schema_privilege('catalog_private', 'USAGE') then
    raise exception 'Anonymous privilege exceeds published catalog';
  end if;
end $$;

reset role;
do $$
begin
  if exists (
    select from pg_class c
    cross join (values ('anon'), ('authenticated'), ('service_role')) as roles(role_name)
    where c.relnamespace = 'public'::regnamespace and c.relkind = 'S'
      and has_sequence_privilege(roles.role_name, c.oid, 'USAGE, SELECT, UPDATE')
  ) then raise exception 'Catalog identity sequence accessible to an API role'; end if;

  if has_table_privilege('authenticated', 'public.scholarships', 'INSERT, UPDATE, DELETE')
      or has_schema_privilege('authenticated', 'catalog_private', 'USAGE')
      or has_schema_privilege('service_role', 'catalog_private', 'USAGE') then
    raise exception 'API role privilege exceeds its Phase 1 boundary';
  end if;

  if exists (
    select from pg_class c join pg_namespace n on n.oid = c.relnamespace
    where n.nspname in ('public', 'catalog_private') and c.relkind = 'r' and not c.relrowsecurity
  ) then raise exception 'A foundation table lacks RLS'; end if;
end $$;
rollback;
