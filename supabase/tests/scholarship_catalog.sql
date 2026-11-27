\ir require-disposable.sql

begin;

set local role service_role;
do $$
declare
  fixture jsonb := '{
    "verifiedOn": "2026-11-25",
    "items": [{
      "slug": "phase-two-test", "name": "Test Scholarship", "provider": "Test Provider",
      "providerType": "university", "countryCode": "GB", "degreeLevels": ["masters"], "fields": [],
        "summary": "A database fixture.", "status": "officially_sourced", "missing": [],
        "officialUrl": "https://example.org", "verifiedOn": "2026-11-24",
      "cycle": {"label": "2026/27", "opens": "2026-02-01", "closes": null, "notes": "Fixture dates."},
      "sources": [{"url": "https://example.org", "covers": "Cycle dates."}],
      "benefits": [{"label": "Tuition", "detail": "Tuition coverage."}],
      "eligibility": [{"label": "Degree", "detail": "Bachelor’s degree.", "mandatory": true}],
      "documents": ["Transcript"]
    }]
  }';
begin
  if public.import_scholarship_catalog(fixture) <> 1 or public.import_scholarship_catalog(fixture) <> 1 then
    raise exception 'Import did not report one row for each pass';
  end if;
  begin
    perform public.import_scholarship_catalog('{"verifiedOn":"2026-11-25","items":[]}');
    raise exception 'Empty publication was accepted';
  exception when raise_exception then
    if sqlerrm <> 'The scholarship catalog payload is empty' then raise; end if;
  end;
end $$;

reset role;
do $$
begin
  if (select count(*) from public.scholarship_catalog where slug = 'phase-two-test') <> 1
      or (select count(*) from catalog_private.reviewed_scholarship_sources where evidence_summary = 'Cycle dates.') <> 1
      or (select count(*) from public.scholarship_requirements where detail = 'Bachelor’s degree.') <> 1
      or (select count(*) from public.scholarship_benefits where detail = 'Tuition coverage.') <> 1
      or (select count(*) from public.scholarship_documents where label = 'Transcript') <> 1 then
    raise exception 'Idempotency or normalization failed';
  end if;

  if exists (select from public.scholarship_cycles where label = '2026/27' and scholarship_id =
    (select id from public.scholarships where slug = 'phase-two-test')
    and (closes_on is not null or last_verified_at::date is distinct from date '2026-11-24')) then
    raise exception 'Import lost verification date or known null';
  end if;
  if (select verified_on from public.scholarship_catalog where slug = 'phase-two-test') <> date '2026-11-24' then
    raise exception 'Record-level publication review date was replaced by the catalogue date';
  end if;

  perform public.import_scholarship_catalog(jsonb_build_object('verifiedOn', '2026-11-25', 'items', (
    select jsonb_agg(jsonb_set(record, '{cycle,label}', '"2027/28"'))
    from public.scholarship_catalog where slug = 'phase-two-test'
  )));
  if (select count(*) from public.scholarship_cycles where scholarship_id =
    (select id from public.scholarships where slug = 'phase-two-test')) <> 2 then
    raise exception 'Cycle rollover removed the prior call';
  end if;

  perform public.import_scholarship_catalog(jsonb_build_object('verifiedOn', '2026-11-26', 'items', (
    select jsonb_agg(record || '{"slug":"second-test","name":"Second Test"}'::jsonb)
    from public.scholarship_catalog where slug = 'phase-two-test'
  )));
  if (select verification_status from public.scholarships where slug = 'phase-two-test') <> 'archived'
      or (select verified_on from public.scholarship_catalog where slug = 'second-test') <> date '2026-11-24' then
    raise exception 'Unpublished record not archived or review date lost';
  end if;
  perform public.import_scholarship_catalog(jsonb_build_object('verifiedOn', '2026-11-26', 'items', (
    select jsonb_agg(record || '{"slug":"phase-two-test","name":"Test Scholarship"}'::jsonb)
    from public.scholarship_catalog where slug = 'second-test'
  )));
  if (select verification_status from public.scholarships where slug = 'phase-two-test') = 'archived' then
    raise exception 'Republished record stayed archived';
  end if;
end $$;

set local role anon;
do $$
begin
  if not (public.read_scholarship_catalog()->'items' @> '[{"slug":"phase-two-test","cycle":{"label":"2027/28"}}]') then
    raise exception 'The anonymous catalogue does not contain the reviewed record';
  end if;
  if (public.read_scholarship_catalog(array['test', 'fixt'])->'matchedSlugs') <> '["phase-two-test"]'::jsonb
     or (public.read_scholarship_catalog(array['missing'])->'matchedSlugs') <> '[]'::jsonb then
    raise exception 'PostgreSQL full-text prefix search failed';
  end if;
  if has_function_privilege('public.import_scholarship_catalog(jsonb)', 'EXECUTE')
      or has_table_privilege('public.scholarship_catalog', 'INSERT, UPDATE, DELETE')
      or has_schema_privilege('catalog_private', 'USAGE') then
    raise exception 'Anonymous privileges exceed public catalogue';
  end if;
end $$;

reset role;
do $$
begin
  if has_function_privilege('authenticated', 'public.import_scholarship_catalog(jsonb)', 'EXECUTE')
      or has_table_privilege('authenticated', 'public.scholarship_catalog', 'INSERT, UPDATE, DELETE')
      or has_schema_privilege('service_role', 'catalog_private', 'USAGE') then
    raise exception 'API roles can write directly or access private evidence';
  end if;
end $$;
rollback;
