begin;

create table public.scholarship_catalog (
  slug text primary key references public.scholarships(slug) on delete cascade,
  record jsonb not null check (record->>'slug' is not distinct from slug),
  verified_on date not null,
  search_text text not null,
  search_document tsvector generated always as (
    pg_catalog.to_tsvector('pg_catalog.simple'::regconfig, search_text)
  ) stored
);
create index scholarship_catalog_search_idx on public.scholarship_catalog using gin (search_document);
alter table public.scholarship_catalog enable row level security;
revoke all on public.scholarship_catalog from public, anon, authenticated, service_role;
grant select (slug, record, verified_on, search_document) on public.scholarship_catalog to anon, authenticated;
create policy catalog_read on public.scholarship_catalog for select to anon, authenticated using (true);

create function public.read_scholarship_catalog(search_terms text[] default '{}') returns jsonb
language sql stable security invoker set search_path = '' as $$
  select pg_catalog.jsonb_build_object(
    'verifiedOn', max(verified_on),
    'items', coalesce(pg_catalog.jsonb_agg(record order by slug), '[]'::jsonb)
  ) || case when pg_catalog.cardinality(search_terms) > 0
    then pg_catalog.jsonb_build_object('matchedSlugs', (
      select coalesce(pg_catalog.jsonb_agg(slug order by slug), '[]'::jsonb)
      from public.scholarship_catalog
      where search_document @@ (
        select pg_catalog.to_tsquery('pg_catalog.simple'::regconfig,
          pg_catalog.string_agg(pg_catalog.quote_literal(term) || ':*', ' & '))
        from pg_catalog.unnest(search_terms[1:120]) as term
        where pg_catalog.length(term) between 1 and 120 and term ~ '^[[:alnum:]]+$'
      )
    ))
    else '{}'::jsonb end
  from public.scholarship_catalog
$$;

revoke all on function public.read_scholarship_catalog(text[]) from public, anon, authenticated, service_role;
grant execute on function public.read_scholarship_catalog(text[]) to anon, authenticated;

create table catalog_private.reviewed_scholarship_sources (
  scholarship_id bigint not null references public.scholarships on delete cascade,
  cycle_id bigint,
  url text not null check (url like 'https://%'),
  reviewed_on date not null,
  evidence_summary text not null,
  foreign key (scholarship_id, cycle_id)
    references public.scholarship_cycles (scholarship_id, id) on delete cascade,
  unique nulls not distinct (scholarship_id, cycle_id, url, reviewed_on, evidence_summary)
);
alter table catalog_private.reviewed_scholarship_sources enable row level security;
revoke all on catalog_private.reviewed_scholarship_sources from public, anon, authenticated, service_role;

create function public.import_scholarship_catalog(payload jsonb) returns integer
language plpgsql security definer set search_path = '' as $$
declare
  item jsonb;
  cycle jsonb;
  provider_key bigint;
  scholarship_key bigint;
  cycle_key bigint;
  reviewed date;
  published_on date := (payload->>'verifiedOn')::date;
begin
  if pg_catalog.jsonb_typeof(payload->'items') is distinct from 'array' or published_on is null then
    raise exception 'Invalid scholarship catalog payload';
  end if;
  if pg_catalog.jsonb_array_length(payload->'items') = 0 then
    raise exception 'The scholarship catalog payload is empty';
  end if;

  -- Serialize imports so one publication cannot interleave with another.
  perform pg_catalog.pg_advisory_xact_lock(24178428);
  for item in select value from pg_catalog.jsonb_array_elements(payload->'items') loop
    reviewed := (item->>'verifiedOn')::date;
    cycle := item->'cycle';
    cycle_key := null;

    insert into public.scholarship_providers (name, provider_type)
      values (item->>'provider', item->>'providerType')
      on conflict (name) do update set provider_type = excluded.provider_type
      returning id into provider_key;

    insert into public.scholarships (slug, provider_id, country_code, name, degree_levels, fields,
      summary, verification_status, missing_fields, official_url)
      values (item->>'slug', provider_key, item->>'countryCode', item->>'name',
        array(select pg_catalog.jsonb_array_elements_text(item->'degreeLevels')),
        array(select pg_catalog.jsonb_array_elements_text(item->'fields')), item->>'summary',
        item->>'status', array(select pg_catalog.jsonb_array_elements_text(item->'missing')), item->>'officialUrl')
      on conflict (slug) do update set provider_id = excluded.provider_id, country_code = excluded.country_code,
        name = excluded.name, degree_levels = excluded.degree_levels, fields = excluded.fields,
        summary = excluded.summary, verification_status = excluded.verification_status,
        missing_fields = excluded.missing_fields, official_url = excluded.official_url
      returning id into scholarship_key;

    if cycle <> 'null'::jsonb then
      insert into public.scholarship_cycles (scholarship_id, label, opens_on, closes_on, academic_year, intake, funding_type,
        tuition_coverage_pct, bangladesh_eligibility, english_note, application_url, application_details, notes,
        verification_status, last_checked_at, last_verified_at)
        values (scholarship_key, cycle->>'label', (cycle->>'opens')::date, (cycle->>'closes')::date, cycle->>'academicYear', cycle->>'intake',
          item->>'fundingType', (item->>'tuitionCoveragePct')::numeric, item->>'bangladeshEligibility',
          item->>'english', item->>'applicationUrl',
          pg_catalog.jsonb_build_object('procedure', item->'applicationProcedure', 'fee', item->'applicationFee',
            'confirmedClosed', cycle->'confirmedClosed'), cycle->>'notes', item->>'status', reviewed, reviewed)
        on conflict (scholarship_id, label) do update set opens_on = excluded.opens_on, closes_on = excluded.closes_on,
          academic_year = excluded.academic_year, intake = excluded.intake,
          funding_type = excluded.funding_type, tuition_coverage_pct = excluded.tuition_coverage_pct,
          bangladesh_eligibility = excluded.bangladesh_eligibility, english_note = excluded.english_note,
          application_url = excluded.application_url, application_details = excluded.application_details, notes = excluded.notes,
          verification_status = excluded.verification_status, last_checked_at = excluded.last_checked_at,
          last_verified_at = excluded.last_verified_at
        returning id into cycle_key;

      if not exists (select 1 from public.scholarship_catalog current
        where current.slug = item->>'slug' and current.record = item) then
        delete from public.scholarship_requirements where cycle_id = cycle_key;
        insert into public.scholarship_requirements (cycle_id, label, detail, mandatory)
          select cycle_key, label, detail, mandatory
          from pg_catalog.jsonb_to_recordset(item->'eligibility') as e(label text, detail text, mandatory boolean);
        delete from public.scholarship_benefits where cycle_id = cycle_key;
        insert into public.scholarship_benefits (cycle_id, label, detail)
          select cycle_key, label, detail from pg_catalog.jsonb_to_recordset(item->'benefits') as b(label text, detail text);
        delete from public.scholarship_documents where cycle_id = cycle_key;
        insert into public.scholarship_documents (cycle_id, label)
          select cycle_key, pg_catalog.jsonb_array_elements_text(item->'documents');
      end if;
    end if;

    insert into catalog_private.reviewed_scholarship_sources
      (scholarship_id, cycle_id, url, reviewed_on, evidence_summary)
      select scholarship_key, cycle_key, url, reviewed, covers
      from pg_catalog.jsonb_to_recordset(item->'sources') as s(url text, covers text)
      on conflict do nothing;

    insert into public.scholarship_catalog (slug, record, verified_on, search_text)
      values (item->>'slug', item, published_on, coalesce(payload->'searchDocuments'->>(item->>'slug'),
        (item->>'name') || ' ' || (item->>'summary')))
      on conflict (slug) do update set record = excluded.record, verified_on = excluded.verified_on,
        search_text = excluded.search_text
      where scholarship_catalog.record is distinct from excluded.record
        or scholarship_catalog.verified_on is distinct from excluded.verified_on
        or scholarship_catalog.search_text is distinct from excluded.search_text;
  end loop;

  delete from public.scholarship_catalog
    where not exists (select 1 from pg_catalog.jsonb_array_elements(payload->'items') as entry
      where entry->>'slug' = scholarship_catalog.slug);
  return pg_catalog.jsonb_array_length(payload->'items');
end;
$$;

revoke all on function public.import_scholarship_catalog(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.import_scholarship_catalog(jsonb) to service_role;

commit;
