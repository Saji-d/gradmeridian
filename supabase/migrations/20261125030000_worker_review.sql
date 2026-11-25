begin;

create table catalog_private.worker_runs (
  id uuid primary key,
  started_at timestamptz not null,
  finished_at timestamptz,
  status text not null check (status in ('running', 'interrupted', 'completed', 'review_required')),
  dry_run boolean not null,
  summary jsonb not null check (jsonb_typeof(summary) = 'object'),
  check (finished_at is null or finished_at >= started_at)
);

create table catalog_private.review_queue (
  fingerprint text primary key check (fingerprint ~ '^[0-9a-f]{64}$'),
  worker_run_id uuid not null references catalog_private.worker_runs,
  source_key text not null,
  state text not null default 'open' check (state in ('open', 'accepted', 'dismissed')),
  created_at timestamptz not null default now(),
  evidence jsonb not null check (jsonb_typeof(evidence) = 'object')
);

create index worker_runs_started_idx on catalog_private.worker_runs (started_at desc);
create index review_queue_run_idx on catalog_private.review_queue (worker_run_id);
create index review_queue_open_idx on catalog_private.review_queue (created_at) where state = 'open';

alter table catalog_private.worker_runs enable row level security;
alter table catalog_private.review_queue enable row level security;
revoke all on catalog_private.worker_runs, catalog_private.review_queue from public, anon, authenticated, service_role;

commit;
