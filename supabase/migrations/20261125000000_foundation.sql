begin;

create schema catalog_private;
revoke all on schema catalog_private from public, anon, authenticated, service_role;

create table public.countries (
  code text primary key check (code ~ '^[A-Z]{2}$'),
  slug text not null unique,
  name text not null,
  region text,
  overview text,
  official_education_url text,
  immigration_url text
);
create table public.universities (
  id bigint generated always as identity primary key,
  slug text not null unique,
  name text not null,
  country_code text not null references public.countries,
  city text,
  website text,
  admissions_url text,
  funding_url text,
  ror_id text unique
);
create index universities_country_idx on public.universities (country_code);
create table public.university_rankings (
  university_id bigint references public.universities on delete cascade,
  publisher text,
  edition text,
  category text,
  rank_label text not null,
  source_url text not null check (source_url like 'https://%'),
  primary key (university_id, publisher, edition, category)
);
create table public.programs (
  id bigint generated always as identity primary key,
  slug text not null unique,
  university_id bigint not null references public.universities,
  name text not null,
  degree text,
  discipline text,
  duration_months smallint check (duration_months > 0),
  credits numeric check (credits > 0),
  language text,
  english_requirement text,
  tuition_note text,
  deadline_note text,
  official_url text not null check (official_url like 'https://%')
);
create index programs_university_idx on public.programs (university_id);
create table public.scholarship_providers (
  id bigint generated always as identity primary key,
  name text not null unique,
  provider_type text not null
);
create table public.scholarships (
  id bigint generated always as identity primary key,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  provider_id bigint not null references public.scholarship_providers,
  country_code text check (country_code ~ '^[A-Z]{2}$'),
  name text not null,
  alternative_names text[],
  category text,
  degree_levels text[],
  fields text[],
  summary text,
  objectives text,
  verification_status text not null default 'unverified' check (verification_status in (
    'unverified', 'officially_sourced', 'verified', 'needs_review', 'stale', 'archived'
  )),
  missing_fields text[],
  official_url text not null check (official_url like 'https://%'),
  created_at timestamptz not null default now(),
  search_document tsvector generated always as (
    to_tsvector('simple', name || ' ' || coalesce(summary, ''))
  ) stored
);
create index scholarships_search_idx on public.scholarships using gin (search_document);
create index scholarships_country_idx on public.scholarships (country_code);
create index scholarships_provider_idx on public.scholarships (provider_id);
create table public.scholarship_cycles (
  id bigint generated always as identity primary key,
  scholarship_id bigint not null references public.scholarships on delete cascade,
  label text not null,
  opens_on date,
  closes_on date,
  deadline_time time,
  deadline_timezone text,
  academic_year text,
  intake text,
  funding_type text,
  tuition_coverage_pct numeric check (tuition_coverage_pct between 0 and 100),
  bangladesh_eligibility text,
  english_note text,
  application_url text check (application_url like 'https://%'),
  application_details jsonb check (jsonb_typeof(application_details) = 'object'),
  notes text,
  missing_fields text[],
  verification_status text not null check (verification_status in (
    'unverified', 'officially_sourced', 'verified', 'needs_review', 'stale', 'archived'
  )),
  last_checked_at timestamptz,
  last_verified_at timestamptz,
  unique (scholarship_id, label),
  unique (scholarship_id, id),
  check (closes_on >= opens_on),
  check (deadline_time is null or (closes_on is not null and deadline_timezone is not null)),
  check (last_verified_at <= last_checked_at)
);
create index scholarship_cycles_deadline_idx on public.scholarship_cycles (closes_on);
create table public.scholarship_programs (
  cycle_id bigint references public.scholarship_cycles on delete cascade,
  program_id bigint references public.programs on delete cascade,
  primary key (cycle_id, program_id)
);
create index scholarship_programs_program_idx on public.scholarship_programs (program_id);
create table public.scholarship_requirements (
  id bigint generated always as identity primary key,
  cycle_id bigint not null references public.scholarship_cycles on delete cascade,
  label text not null,
  detail text not null,
  mandatory boolean
);
create table public.scholarship_benefits (
  id bigint generated always as identity primary key,
  cycle_id bigint not null references public.scholarship_cycles on delete cascade,
  label text not null,
  detail text not null,
  amount numeric check (amount >= 0),
  currency text check (currency ~ '^[A-Z]{3}$'),
  period text,
  estimated boolean,
  check (amount is null or currency is not null)
);
create table public.scholarship_documents (
  id bigint generated always as identity primary key,
  cycle_id bigint not null references public.scholarship_cycles on delete cascade,
  label text not null,
  purpose text,
  mandatory boolean,
  required_format text
);
create index scholarship_requirements_cycle_idx on public.scholarship_requirements (cycle_id);
create index scholarship_benefits_cycle_idx on public.scholarship_benefits (cycle_id);
create index scholarship_documents_cycle_idx on public.scholarship_documents (cycle_id);

create table catalog_private.sources (
  id text primary key,
  name text not null,
  owner text not null,
  base_url text not null check (base_url like 'https://%'),
  trust text not null,
  access_restrictions text,
  crawl_permission text,
  refresh_days integer check (refresh_days > 0)
);
create table catalog_private.source_records (
  id bigint generated always as identity primary key,
  source_id text not null references catalog_private.sources,
  url text not null check (url like 'https://%'),
  extracted_at timestamptz not null default now(),
  content_hash text check (content_hash ~ '^[a-f0-9]{64}$'),
  unique (source_id, url, extracted_at)
);
create table catalog_private.field_evidence (
  scholarship_id bigint not null references public.scholarships on delete cascade,
  cycle_id bigint,
  source_record_id bigint not null references catalog_private.source_records,
  field_path text not null,
  evidence_summary text not null,
  foreign key (scholarship_id, cycle_id)
    references public.scholarship_cycles (scholarship_id, id) on delete cascade,
  unique nulls not distinct (scholarship_id, cycle_id, source_record_id, field_path)
);
create index field_evidence_source_idx on catalog_private.field_evidence (source_record_id);
create table catalog_private.verification_events (
  id bigint generated always as identity primary key,
  cycle_id bigint not null references public.scholarship_cycles on delete cascade,
  source_record_id bigint references catalog_private.source_records,
  checked_at timestamptz not null default now(),
  outcome text not null check (outcome in ('confirmed', 'conflict', 'unavailable', 'stale')),
  notes text
);
create index verification_events_cycle_idx on catalog_private.verification_events (cycle_id, checked_at);
create index verification_events_source_idx on catalog_private.verification_events (source_record_id);
create table catalog_private.change_history (
  id bigint generated always as identity primary key,
  cycle_id bigint not null references public.scholarship_cycles on delete cascade,
  changed_at timestamptz not null default now(),
  field_path text not null,
  previous_value jsonb,
  new_value jsonb,
  check (previous_value is distinct from new_value)
);
create index change_history_cycle_idx on catalog_private.change_history (cycle_id, changed_at);

create table public.ielts_resources (
  id text primary key,
  name text not null,
  provider text not null,
  official boolean not null,
  url text not null check (url like 'https://%'),
  module text not null,
  variant text not null,
  category text not null,
  access text not null,
  registration_required boolean,
  level text,
  restrictions text,
  description text,
  outcome text,
  verified_on date not null
);
create table public.ielts_mock_tests (
  id text primary key,
  name text not null,
  provider text not null,
  official boolean not null,
  url text not null check (url like 'https://%'),
  modules text[] not null,
  variant text not null,
  access text not null,
  registration_required boolean,
  duration_minutes integer check (duration_minutes > 0),
  scoring text,
  explanations text,
  verified_on date not null
);

create table public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  preferences jsonb not null default '{}' check (jsonb_typeof(preferences) = 'object'),
  created_at timestamptz not null default now()
);
create table public.bookmarks (
  user_id uuid references auth.users on delete cascade,
  scholarship_id bigint references public.scholarships on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, scholarship_id)
);
create index bookmarks_scholarship_idx on public.bookmarks (scholarship_id);

alter table public.countries enable row level security;
revoke all on public.countries from public, anon, authenticated, service_role;
grant select on public.countries to anon, authenticated;
create policy catalog_read on public.countries for select to anon, authenticated using (true);

alter table public.universities enable row level security;
revoke all on public.universities from public, anon, authenticated, service_role;
grant select on public.universities to anon, authenticated;
create policy catalog_read on public.universities for select to anon, authenticated using (true);

alter table public.university_rankings enable row level security;
revoke all on public.university_rankings from public, anon, authenticated, service_role;
grant select on public.university_rankings to anon, authenticated;
create policy catalog_read on public.university_rankings for select to anon, authenticated using (true);

alter table public.programs enable row level security;
revoke all on public.programs from public, anon, authenticated, service_role;
grant select on public.programs to anon, authenticated;
create policy catalog_read on public.programs for select to anon, authenticated using (true);

alter table public.scholarship_providers enable row level security;
revoke all on public.scholarship_providers from public, anon, authenticated, service_role;
grant select on public.scholarship_providers to anon, authenticated;
create policy catalog_read on public.scholarship_providers for select to anon, authenticated using (true);

alter table public.scholarships enable row level security;
revoke all on public.scholarships from public, anon, authenticated, service_role;
grant select on public.scholarships to anon, authenticated;
create policy catalog_read on public.scholarships for select to anon, authenticated using (true);

alter table public.scholarship_cycles enable row level security;
revoke all on public.scholarship_cycles from public, anon, authenticated, service_role;
grant select on public.scholarship_cycles to anon, authenticated;
create policy catalog_read on public.scholarship_cycles for select to anon, authenticated using (true);

alter table public.scholarship_programs enable row level security;
revoke all on public.scholarship_programs from public, anon, authenticated, service_role;
grant select on public.scholarship_programs to anon, authenticated;
create policy catalog_read on public.scholarship_programs for select to anon, authenticated using (true);

alter table public.scholarship_requirements enable row level security;
revoke all on public.scholarship_requirements from public, anon, authenticated, service_role;
grant select on public.scholarship_requirements to anon, authenticated;
create policy catalog_read on public.scholarship_requirements for select to anon, authenticated using (true);

alter table public.scholarship_benefits enable row level security;
revoke all on public.scholarship_benefits from public, anon, authenticated, service_role;
grant select on public.scholarship_benefits to anon, authenticated;
create policy catalog_read on public.scholarship_benefits for select to anon, authenticated using (true);

alter table public.scholarship_documents enable row level security;
revoke all on public.scholarship_documents from public, anon, authenticated, service_role;
grant select on public.scholarship_documents to anon, authenticated;
create policy catalog_read on public.scholarship_documents for select to anon, authenticated using (true);

alter table public.ielts_resources enable row level security;
revoke all on public.ielts_resources from public, anon, authenticated, service_role;
grant select on public.ielts_resources to anon, authenticated;
create policy catalog_read on public.ielts_resources for select to anon, authenticated using (true);

alter table public.ielts_mock_tests enable row level security;
revoke all on public.ielts_mock_tests from public, anon, authenticated, service_role;
grant select on public.ielts_mock_tests to anon, authenticated;
create policy catalog_read on public.ielts_mock_tests for select to anon, authenticated using (true);

alter table catalog_private.sources enable row level security;
revoke all on catalog_private.sources from public, anon, authenticated, service_role;
alter table catalog_private.source_records enable row level security;
revoke all on catalog_private.source_records from public, anon, authenticated, service_role;
alter table catalog_private.field_evidence enable row level security;
revoke all on catalog_private.field_evidence from public, anon, authenticated, service_role;
alter table catalog_private.verification_events enable row level security;
revoke all on catalog_private.verification_events from public, anon, authenticated, service_role;
alter table catalog_private.change_history enable row level security;
revoke all on catalog_private.change_history from public, anon, authenticated, service_role;

alter table public.profiles enable row level security;
revoke all on public.profiles from public, anon, authenticated, service_role;
grant select, insert, update, delete on public.profiles to authenticated;
create policy owner_access on public.profiles for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

alter table public.bookmarks enable row level security;
revoke all on public.bookmarks from public, anon, authenticated, service_role;
grant select, insert, delete on public.bookmarks to authenticated;
create policy owner_access on public.bookmarks for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Supabase can grant sequence access by default in the public schema.
revoke all on sequence
  public.universities_id_seq,
  public.programs_id_seq,
  public.scholarship_providers_id_seq,
  public.scholarships_id_seq,
  public.scholarship_cycles_id_seq,
  public.scholarship_requirements_id_seq,
  public.scholarship_benefits_id_seq,
  public.scholarship_documents_id_seq
from public, anon, authenticated, service_role;

commit;
