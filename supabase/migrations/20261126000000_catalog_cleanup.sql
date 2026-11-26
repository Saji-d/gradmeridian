begin;

-- A record the importer unpublishes stays as history but is marked archived.
create function catalog_private.archive_unpublished_scholarship() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.scholarship_cycles set verification_status = 'archived'
    where scholarship_id = (select id from public.scholarships where slug = old.slug);
  update public.scholarships set verification_status = 'archived' where slug = old.slug;
  return null;
end;
$$;
revoke all on function catalog_private.archive_unpublished_scholarship() from public, anon, authenticated, service_role;
create trigger archive_unpublished after delete on public.scholarship_catalog
  for each row execute function catalog_private.archive_unpublished_scholarship();

-- The publication row carries each record's own review date, not the catalogue date.
create function catalog_private.use_record_review_date() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.verified_on := coalesce((new.record->>'verifiedOn')::date, new.verified_on);
  return new;
end;
$$;
revoke all on function catalog_private.use_record_review_date() from public, anon, authenticated, service_role;
create trigger record_review_date before insert or update on public.scholarship_catalog
  for each row execute function catalog_private.use_record_review_date();

-- The product has no accounts, so signed-in API roles need no write access.
revoke insert, update, delete on public.profiles from authenticated;
revoke insert, delete on public.bookmarks from authenticated;

commit;
