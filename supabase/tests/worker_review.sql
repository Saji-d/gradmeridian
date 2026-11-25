do $$
declare
  target regclass;
  role_name text;
begin
  foreach target in array array[
    'catalog_private.worker_runs'::regclass,
    'catalog_private.review_queue'::regclass
  ] loop
    if not (select relrowsecurity from pg_class where oid = target) then
      raise exception 'RLS disabled on %', target;
    end if;
    foreach role_name in array array['anon', 'authenticated', 'service_role'] loop
      if has_table_privilege(role_name, target, 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then
        raise exception '% has privileges on %', role_name, target;
      end if;
    end loop;
  end loop;
end
$$;
