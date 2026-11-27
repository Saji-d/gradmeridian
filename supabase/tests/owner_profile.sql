\ir require-disposable.sql

begin;

-- Fictional users: 11 is the designated owner, 12 is another signed-in account.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000011', 'owner@example.test'),
  ('00000000-0000-0000-0000-000000000012', 'other@example.test');

create function pg_temp.refused(statement text) returns void language plpgsql as $$
begin
  execute statement;
  raise exception 'Statement was allowed: %', statement;
exception when insufficient_privilege then null;
end $$;

create function pg_temp.affected(statement text) returns bigint language plpgsql as $$
declare total bigint;
begin
  execute statement;
  get diagnostics total = row_count;
  return total;
end $$;

-- Before an owner is designated, no account can use the table.
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000011', true);
do $$
begin
  if public.is_owner() then raise exception 'Owner reported before designation'; end if;
  perform pg_temp.refused($q$insert into public.owner_profile (record) values ('{}')$q$);
end $$;

reset role;
-- Mirror the guarded owner designation SQL in docs/DEPLOYMENT.md.
do $$
declare
  matches integer;
  target_id uuid;
begin
  select count(*), (array_agg(id))[1] into matches, target_id
  from auth.users
  where lower(email) = lower('owner@example.test');
  if matches <> 1 then
    raise exception 'Expected exactly one Auth user matching the supplied email';
  end if;
  if exists (select from owner_private.owner) then
    raise exception 'An owner is already designated; review before changing it';
  end if;
  insert into owner_private.owner (user_id) values (target_id);
  if (select count(*) from owner_private.owner) <> 1 then
    raise exception 'Owner designation did not produce exactly one owner';
  end if;
end $$;
do $$
begin
  begin
    insert into owner_private.owner (user_id) values ('00000000-0000-0000-0000-000000000012');
    raise exception 'A second owner was accepted';
  exception when unique_violation then null;
  end;
end $$;

-- The owner can create, read, change and delete the record, only under their own id.
set local role authenticated;
do $$
begin
  if not public.is_owner() then raise exception 'Owner not recognised'; end if;
  insert into public.owner_profile (record) values ('{"version":2}');
  if (select count(*) from public.owner_profile) <> 1 then raise exception 'Owner cannot read'; end if;
  if pg_temp.affected($q$update public.owner_profile set record = '{"version":2,"profile":{}}'$q$) <> 1 then
    raise exception 'Owner cannot update';
  end if;
  perform pg_temp.refused($q$insert into public.owner_profile (user_id, record)
    values ('00000000-0000-0000-0000-000000000012', '{}')$q$);
  perform pg_temp.refused($q$update public.owner_profile set user_id = '00000000-0000-0000-0000-000000000012'$q$);
  perform pg_temp.refused('select * from owner_private.owner');
end $$;

-- Another account sees nothing and cannot write, including under the owner's id.
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000012', true);
do $$
begin
  if public.is_owner() then raise exception 'Another account reported as owner'; end if;
  if exists (select from public.owner_profile) then raise exception 'Another account can read'; end if;
  perform pg_temp.refused($q$insert into public.owner_profile (record) values ('{}')$q$);
  -- The refusal is the policy, not a duplicate key, so it reveals nothing about the owner's row.
  perform pg_temp.refused($q$insert into public.owner_profile (user_id, record)
    values ('00000000-0000-0000-0000-000000000011', '{}')$q$);
  perform pg_temp.refused($q$insert into public.owner_profile (user_id, record)
    values ('00000000-0000-0000-0000-000000000011', '{}') on conflict (user_id) do update set record = '{}'$q$);
  if pg_temp.affected($q$update public.owner_profile set record = '{}'$q$) <> 0
      or pg_temp.affected('delete from public.owner_profile') <> 0 then
    raise exception 'Another account changed rows';
  end if;
  perform pg_temp.refused($q$insert into owner_private.owner (user_id)
    values ('00000000-0000-0000-0000-000000000012')$q$);
end $$;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  perform pg_temp.refused('select * from public.owner_profile');
  perform pg_temp.refused($q$insert into public.owner_profile (user_id, record)
    values ('00000000-0000-0000-0000-000000000011', '{}')$q$);
  perform pg_temp.refused($q$update public.owner_profile set record = '{}'$q$);
  perform pg_temp.refused('delete from public.owner_profile');
  perform pg_temp.refused('select public.is_owner()');
  perform pg_temp.refused('select * from owner_private.owner');
end $$;

reset role;
do $$
begin
  if has_schema_privilege('service_role', 'owner_private', 'USAGE')
      or has_table_privilege('service_role', 'public.owner_profile', 'SELECT')
      or has_function_privilege('anon', 'public.is_owner()', 'EXECUTE')
      or has_function_privilege('service_role', 'public.is_owner()', 'EXECUTE')
      or not has_function_privilege('authenticated', 'public.is_owner()', 'EXECUTE')
      or not exists (
        select from pg_proc
        where oid = 'public.is_owner()'::regprocedure
          and prosecdef
          and proconfig @> array['search_path=""']
      )
      or exists (select from pg_class where relnamespace in ('public'::regnamespace, 'owner_private'::regnamespace)
        and relkind = 'r' and not relrowsecurity) then
    raise exception 'Owner data boundary is too wide';
  end if;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000011', true);
do $$
begin
  if pg_temp.affected('delete from public.owner_profile') <> 1 then raise exception 'Owner cannot delete'; end if;
end $$;
rollback;
