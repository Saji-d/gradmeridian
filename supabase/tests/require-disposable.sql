\set ON_ERROR_STOP on
\if :{?disposable_fixture}
\else
  \set disposable_fixture ''
\endif

select set_config('gradmeridian.fixture_opt_in', :'disposable_fixture', false) as fixture_setting \gset
do $$
begin
  if current_setting('gradmeridian.fixture_opt_in') <> '1'
    or inet_server_addr() is not null
    or shobj_description((select oid from pg_database where datname = current_database()), 'pg_database')
      is distinct from 'GradMeridian disposable fixture database'
  then
    raise exception 'Fixture refused: use an explicitly marked disposable database over a local Unix socket';
  end if;
end
$$;
