\ir require-disposable.sql

begin;
set local role service_role;
select public.import_academic_catalog('{"universities":[{"slug":"test-university"}],"programs":[{"slug":"test-programme"}]}');
select public.import_academic_catalog('{"universities":[{"slug":"test-university"}],"programs":[{"slug":"test-programme"}]}');
do $$
begin
  begin
    perform public.import_academic_catalog('{"universities":[{"rankings":[{"license":"CC0-1.0","rank":"1"}]}],"programs":[{}]}');
    raise exception 'Numeric rank unexpectedly published';
  exception when check_violation then null;
  end;
end
$$;
reset role;

set local role anon;
do $$
begin
  if (select count(*) from public.academic_catalog) <> 1 or
     public.read_academic_catalog()->'programs'->0->>'slug' is distinct from 'test-programme' then
    raise exception 'Anonymous read did not return published academic catalogue';
  end if;
  begin
    perform public.import_academic_catalog('{}');
    raise exception 'Anonymous import unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.academic_catalog;
    raise exception 'Anonymous delete unexpectedly succeeded';
  exception when insufficient_privilege then null;
  end;
end
$$;
reset role;
set local role authenticated;
do $$
begin
  if public.read_academic_catalog()->'universities'->0->>'slug' is distinct from 'test-university'
    or has_function_privilege(current_user, 'public.import_academic_catalog(jsonb)', 'execute')
    or has_table_privilege(current_user, 'public.academic_catalog', 'insert,update,delete,truncate') then
    raise exception 'Unexpected authenticated academic catalogue privileges';
  end if;
end
$$;
rollback;
