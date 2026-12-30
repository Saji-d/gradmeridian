# GradMeridian Phase 4 review

Phase 4 adds a bounded collection and review pipeline. The curated registry supplies 27 source records. The link workers also inspect the registry for permissions covering 39 programme links, 46 IELTS resource records and 15 IELTS mock references. One exact scholarship URL is cleared for live collection. Every other source or link is routed to manual review.

The weekly workflow described here is the Phase 4 baseline. See the [current trial configuration](WORKER_ARCHITECTURE.md#scholarship-discovery-and-recurring-intakes).

## Live result

```sh
python3 -m workers.sync --dry-run --source erasmus-plus \
  --state-dir /tmp/gradmeridian-phase4-dry \
  --report /tmp/gradmeridian-phase4-live.json
```

The run made four requests. Both robots endpoints returned HTTP 200 and allowed the requested scope. The legal notice returned HTTP 200 and matched the reviewed SHA-256 fingerprint `2effb58ab6c162827771cade618a885f1031ed7a548c88c92749602f8d4e1119`. The catalogue target returned HTTP 200 with content hash `8de89771875dcf9e55d9cd17f99e02195b0866878fab8c5e560089ad86dde496`. The adapter confirmed programme existence and matched the existing `erasmus-mundus-joint-masters` seed. The report recorded one baseline review item. Intake, application dates and other cycle-specific facts remain unknown. The dry run produced no persistent checkpoint or page body. [Erasmus+ target](https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters), [Erasmus+ robots](https://erasmus-plus.ec.europa.eu/robots.txt), [Commission reuse notice](https://commission.europa.eu/legal-notice_en), [Policy-host robots](https://commission.europa.eu/robots.txt)

## Verification

| Check | Outcome |
| --- | --- |
| Offline registry and seed validation | Passed |
| Python unit tests | 18 passed, including exact egress scope, blocked policy and redirects, a killed subprocess, conditional requests and hash fallback, retry pacing and backoff, extraction, link-only handling, duplicate and cycle identity, checkpoint retention and queue review |
| Docker PostgreSQL fixture checks | All migrations, existing catalog checks and worker RLS checks passed |
| Local Supabase PostgreSQL Docker image | Applied every migration and verified worker RLS and grant revocation for anon, authenticated and service roles. The test container ran without networking and was removed |
| App checks in an isolated checkout on Node 24 | Lint, type generation and TypeScript, eight unit tests, the production build and nine Chromium end-to-end tests passed |
| Workflow YAML and diff | YAML parsed locally, and `git diff --check` passed |

The initial in-place app build automatically loaded the local environment file. Its contents were never inspected or printed. The verification above was repeated from an isolated source copy with local environment files excluded.

The Phase 1 fetcher finding is closed for the worker entry point. A supervised child with a hard wall-clock deadline covers DNS and response headers. The HTTP allowlist permits only the registered exact target, terms URL and the two robots endpoints. The pinned TLS transport rejects redirects and unsafe DNS destinations. See [worker architecture](WORKER_ARCHITECTURE.md).

## Operating limits

The workflow needs no secrets and writes only an Actions checkpoint cache and an eight-day review artifact. Merging to the default branch activates the weekly schedule. The owner can pause it with the non-secret `WORKER_SCHEDULE_PAUSED` variable. At a three-minute timeout, five weekly runs use at most 15 runner minutes in a month. Four optional manual runs add at most 12 minutes. Cache eviction causes a fresh baseline. GitHub Actions execution and aggregate billing remain unverified. [Free-tier budget](FREE_TIER_BUDGET.md)

Programme and IELTS workers have fixture coverage for health and change detection. All current links remain manual pending exact approval. The Erasmus adapter extracts programme existence. Detecting structured changes to intake dates, eligibility and funding requires additional reviewed adapters. Content changes on the approved page queue a human review even when headline facts remain identical. The review migration remains local, and the admin route remains unavailable until authentication and authorization exist.

## Suggested commit groups

| Commit | Files |
| --- | --- |
| `feat: add bounded review-only worker sync` | `workers/`, worker workflow, checkpoint ignores and fixtures |
| `feat: add private worker review tables` | `supabase/`, migration check and CI step label |
| `docs: document Phase 4 worker operation and review` | Phase 4 review, implementation status, worker architecture, pipeline and free-tier budget |

## Independent review

- **Source permission.** The Erasmus+ footer links to the European Commission’s own legal notice. The worker now checks that exact notice and its approved hash. The bounded rerun on 2026-11-25 made four requests in about five seconds. Both robots policies returned HTTP 200 and allowed their respective paths. The linked notice and Erasmus+ page returned HTTP 200 and matched the hashes above. The Commission notice permits reuse of eligible EU-owned content subject to attribution and indication of changes. The adapter records a factual programme name and source link, leaving intake details unknown. All other catalog targets remain manual. [Erasmus+ target](https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters), [Commission legal notice](https://commission.europa.eu/legal-notice_en)
- **Egress and deadlines.** The terms URL now undergoes the same URL checks as the target. The DNS filter rejects additional special-use addresses consistently across Python versions. Offline tests confirm rejection of mixed and special-use DNS answers, redirects, an unapproved path, and an oversized response. The supervisor test confirms termination of a stalled child. The live sync remained within the request and time budgets.
- **Scheduling and publishing.** The weekly job runs on the default branch once merged. Setting `WORKER_SCHEDULE_PAUSED=true` pauses scheduled runs and leaves manual dispatch available. Both workflows specify read-only repository permissions and full action commit pins. The worker job uses no configured secrets. One job runs at a time, with a three-minute timeout and eight-day artifact retention. Five scheduled runs cap the monthly contribution at 15 runner minutes before optional manual runs, within the published 2,000-minute GitHub Free allowance for standard Linux runners. Account-wide usage and the first scheduled run remain unverified. The worker writes review JSON and cache state. Publishing still requires an owner action. [GitHub scheduling](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule), [GitHub Actions billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions)
- **Migration and privacy.** All migrations and the RLS suite passed against local PostgreSQL and the cached Supabase PostgreSQL image. The additive migration creates private tables and indexes inside one transaction. RLS is enabled and table access is revoked from public, anonymous, authenticated and service roles. No hosted schema was accessed. The changed-file credential and personal-data scan surfaced only the reserved example address in a URL rejection fixture.
- **Checks and cleanup.** Registry validation, 19 Python tests, workflow YAML checks and `git diff --check` passed. An isolated Node 24 source copy with environment files excluded passed lint, TypeScript, eight unit tests, production build and nine Chromium tests. Both disposable database containers were removed. The host Docker service and socket were already active and remain active because stopping them requires administrator authorization.
