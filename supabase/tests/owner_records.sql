\ir require-disposable.sql

begin;

-- Fictional users: 21 is the designated owner, 22 is another signed-in account.
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-000000000021', 'records-owner@example.test'),
  ('00000000-0000-0000-0000-000000000022', 'records-other@example.test');
delete from owner_private.owner;
insert into owner_private.owner (user_id) values ('00000000-0000-0000-0000-000000000021');

create function pg_temp.refused(statement text) returns void language plpgsql as $$
begin
  execute statement;
  raise exception 'Statement was allowed: %', statement;
exception when insufficient_privilege or check_violation then null;
end $$;

set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000021', true);
do $$
declare total bigint;
begin
  if not public.owner_planner_available() then raise exception 'Owner could not use planner'; end if;
  insert into public.owner_record (key, record) values ('bookmarks', '{}'), ('planner', '{"first":{},"second":{}}');
  update public.owner_record set revision = 2 where key = 'planner' and revision = 1;
  get diagnostics total = row_count;
  if total <> 1 then raise exception 'Owner could not update planner'; end if;
  update public.owner_record set revision = 3 where key = 'planner' and revision = 1;
  get diagnostics total = row_count;
  if total <> 0 then raise exception 'A stale revision updated the planner'; end if;
  update public.owner_record set record = '{"a":1}', revision = 2 where key = 'bookmarks' and revision = 1;
  get diagnostics total = row_count;
  if total <> 1 then raise exception 'Owner could not update'; end if;
  update public.owner_record set revision = 3 where key = 'bookmarks' and revision = 1;
  get diagnostics total = row_count;
  if total <> 0 then raise exception 'A stale revision updated the row'; end if;
  perform pg_temp.refused($q$insert into public.owner_record (key, record) values ('other', '{}')$q$);
  perform pg_temp.refused($q$insert into public.owner_record (key, record) values ('ielts', '[]')$q$);
end $$;

select set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000022', true);
do $$
declare total bigint;
begin
  if public.owner_planner_available() then raise exception 'Another account could use planner'; end if;
  if exists (select from public.owner_record) then raise exception 'Another account read the owner records'; end if;
  update public.owner_record set record = '{}';
  get diagnostics total = row_count;
  if total <> 0 then raise exception 'Another account updated the owner records'; end if;
  delete from public.owner_record;
  get diagnostics total = row_count;
  if total <> 0 then raise exception 'Another account deleted the owner records'; end if;
  perform pg_temp.refused($q$insert into public.owner_record (key, record) values ('planner', '{}')$q$);
  perform pg_temp.refused($q$insert into public.owner_record (user_id, key, record)
    values ('00000000-0000-0000-0000-000000000021', 'planner', '{}')$q$);
end $$;

reset role;
set local role anon;
do $$
begin
  perform pg_temp.refused('select * from public.owner_record');
  perform pg_temp.refused('select public.owner_planner_available()');
  perform pg_temp.refused($q$insert into public.owner_record (key, record) values ('planner', '{}')$q$);
end $$;

rollback;
