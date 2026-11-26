begin;

alter table public.owner_record
  drop constraint owner_record_key_check,
  add constraint owner_record_key_check
    check (key in ('applications', 'bookmarks', 'ielts', 'device-key', 'planner'));

-- An empty planner query looks the same before and after the key is added.
create function public.owner_planner_available() returns boolean
language sql stable security invoker set search_path = ''
as $$ select public.is_owner() $$;

revoke all on function public.owner_planner_available() from public, anon, authenticated, service_role;
grant execute on function public.owner_planner_available() to authenticated;

commit;
