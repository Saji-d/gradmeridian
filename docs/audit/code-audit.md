# Code, security, data integrity, worker and free-tier audit

Improvement Phase A, spec sections 3, 4, 21 to 24 and 29. Audited 2026-11-26 on branch `improve-a` (head `14cce7e`) and https://gradmeridian.vercel.app. Audit only: no application code, seeds, tests, workflows or configuration changed. Nothing remote was modified.

The product has no sign-ups or accounts by owner decision (2026-11-26). No recommendation here reverses that.

## 1. Summary

- No critical issue found. No committed secret, XSS path or SSRF path was found, and the dependency audit is clean.
- High: My Matches can rank a closed award with a failed mandatory requirement first, shown as 100% alignment.
- High: matching evaluates a small part of two awards out of 20 and ignores most of the profile the visitor fills in.
- High: the scheduled worker automates 1 of 129 tracked links and has never run on its schedule.
- Medium themes: date-only deadlines compared in UTC, stale or silent catalogue fallbacks, import leftovers, and free-tier use that is much higher per page view than the budget assumes.

## 2. Architecture as built

| Layer | Implementation |
|---|---|
| Web | Next.js 16.4.6 App Router, React 19.3.1, region `sin1`. Every page route is server rendered on demand (build output). `src/proxy.ts` sets a per-request CSP nonce |
| Catalogue | `src/lib/scholarship-data.ts` calls two Supabase RPCs (`read_scholarship_catalog`, `read_academic_catalog`) with 300 s revalidation, and falls back to the checked-in JSON seeds |
| Data | 20 scholarships (18 with a cycle), 25 universities, 39 programmes, 13 countries, 46 IELTS resources, 15 mock tests, 29 registered sources |
| Visitor data | `localStorage` only: profile, applications, bookmarks, IELTS study record (including one audio recording) |
| Database | 4 migrations. RLS on every table. Normalised catalogue tables plus two publication tables; operator tables in `catalog_private` |
| Import | `scripts/import-scholarships.mts` with a service-role key, two RPC calls |
| Workers | Standard-library Python. Review only, never writes to the database. State in Actions cache, report as an artifact |
| CI | `ci.yml` (push to main, PRs), `worker-sync.yml` (Tuesday cron and manual), `workers.yml` (manual) |

Feature inventory seen in code: scholarship search, filter, sort and detail; countries, universities, programmes and disciplines; bookmarks and comparison; My Matches, profile, settings; applications, documents, calendar, reminders with CSV, ICS and JSON export; IELTS overview, skill pages, short drills, writing and speaking practice, resources, mock list, study plan and progress. `/admin*` returns a placeholder page.

## 3. Checks run

All local runs used a copy of the tracked files under `/tmp` with no `.env.local`, since deleted. Local Node was 26.13.1; the project declares 24.x.

| Check | Result |
|---|---|
| `eslint src tests *.config.*` | pass |
| `next typegen && tsc --noEmit` | pass |
| `vitest run` | 6 files, 27 tests passed |
| `python3 -m workers` | seed and registry validation passed |
| `python3 -m unittest discover -s workers/tests` | 22 tests passed |
| `python3 -m workers.ielts_review` | nothing due |
| `next build` (no env files) | pass |
| `pnpm audit`, `pnpm audit --prod` | no known vulnerabilities |
| `scripts/check-migrations.sh` (local network-less container) | passed |
| Playwright end-to-end | not run locally. Latest CI run 45693090600 reports 23 passed |

`pnpm outdated`: `@types/react` and `lucide-react` have small updates; `eslint` 10, `typescript` 7 and `@types/node` 26 are major versions.

## 4. Confirmed bugs

"Confirmed" means reproduced by a run or a request, or directly determined by the cited code.

### High

**B1. Ineligible and closed award ranks first with "100%".**
`src/features/profile/matching.ts:182` sorts by alignment score only, ignoring mandatory failure and closure. Reproduced with `sortMatches` on the real seeds (day 2026-11-26): profile with nationality BD, residence NZ, apply-from BD, 60 relevant months, course builds on study. First result: `australia-awards-bangladesh`, "Mandatory requirement unmet", alignment 100, closed = true. This is the default sort. The score rests on a single optional factor.
Fix: order by route availability, closed state and mandatory status before score; hide or qualify the score when a mandatory requirement fails.

**B2. Scheduled automation covers almost nothing and is unproven on schedule.** Details in section 7.
- `gh run list`: two "Worker review sync" runs, both `workflow_dispatch`, none `schedule`. The first cron slot after the 2026-11-25 merge is Tuesday 2026-12-01 04:27 UTC.
- Run 45669230375 report: 126 links `manual_review / no_exact_approval`, 1 fetched (Erasmus+ baseline, 4 HTTP attempts).
- Run 45693141680 report: 128 `manual_review`, 1 `deferred` until 2026-12-25, 0 HTTP attempts.
- The weekly runs on Dec 1, 8, 15 and 22 will therefore make no fetch.
- `workers/approvals.py` holds one approval.

A green run here means the report was written, not that data was checked.

### Medium

**B3. Deadlines are date-only and compared with the UTC date.**
`src/lib/scholarship-search.ts:8` treats a cycle as closed only when `closes < today`, with `today = new Date().toISOString().slice(0,10)`. Deadline time and zone exist only as prose in `cycle.notes`; the database columns `deadline_time` and `deadline_timezone` are never filled by `import_scholarship_catalog`. Example: MBZUAI closes 2026-12-15 17:00 GST (13:00 UTC), yet the site would show "Within recorded dates" until 2026-12-16 00:00 UTC, 11 hours late. Zones behind UTC err the other way for the evening of the last day.
Fix: store time and IANA zone per cycle; where unknown, show "closes today, check the time" on the last day.

**B4. Tentative dates are shown as a normal open window.**
`kaust-fellowship` notes say "Dates are tentative", but `applicationWindow` returns "Within recorded dates". The schema has no tentative, rolling or archived state (spec 22 asks for Open, Upcoming, Closed, Rolling, Unconfirmed, Tentative, Archived). `ubc-mastercard-foundation-scholars` (opening date, no close) reads "Window unconfirmed".

**B5. "Evaluated requirements satisfied" can never appear.**
`matching.ts:147` appends "Full official criteria: unknown" to every applicable award, so `mandatoryStatus` (line 99) returns only "unmet" or "Needs verification". With an ideal profile all 20 awards read "Needs verification". The unit test of that state passes a synthetic array.
Related: `matching.ts:145` can only produce `unknown` or `pending` for English, so IELTS 9.0 in every band still leaves English unresolved.

**B6. Searched and unsearched views can disagree for the cache window.**
`scholarship-data.ts:56` fetches searches with `no-store` but the plain list with `revalidate: 300`. After an import, a search returns the new catalogue while list, home, country and detail pages can still show the old one. With stale-while-revalidate, the first request after expiry also gets the old copy, so "300 s" is not an upper bound after a quiet period. There is no on-demand revalidation. This is the same class as the earlier 18 versus 20 difference.

**B7. Fallback to the bundled snapshot is silent almost everywhere.**
Only the scholarship list reads `usingSnapshot` (`src/app/scholarships/(index)/page.tsx:53`). Home, detail, My Matches, bookmarks, compare and country pages show fallback data with no notice. `getAcademics` (`scholarship-data.ts:32-45`) returns the seed on any failure with no flag at all.

**B8. Imports leave removed records publicly readable in the normalised tables.**
`import_scholarship_catalog` deletes only from `scholarship_catalog` (migration `20261125010000`, line 145). Reproduced in a local PostgreSQL 17 container with the real seed:

| Step | catalogue | scholarships | cycles | requirements |
|---|---|---|---|---|
| import | 20 | 20 | 18 | 44 |
| same import again | 20 | 20 | 18 | 44 |
| one award removed | 19 | 20 | 18 | 44 |
| one cycle label changed | 19 | 20 | 19 | 47 |

After removal, role `anon` still reads the removed row in `public.scholarships`. Repeat imports are idempotent. A corrected cycle label creates a second cycle (history by design for new years, a duplicate for a typo). The website reads only the publication tables, so the leftovers are visible through the Data API only.
Fix: set `verification_status = 'archived'` for absent slugs; do not hard delete.

**B9. Each page view triggers many dynamic requests.**
Measured with headless Chromium on production:

| Page | 1440 px: requests / RSC prefetches | 390 px |
|---|---|---|
| `/` | 38 / 27 | 23 / 12 |
| `/scholarships` | 40 / 27 | 19 / 6 |
| `/universities` | 38 / 24 | 19 / 5 |
| `/my-matches` | 38 / 24 | 24 / 10 |
| `/ielts/speaking` | 31 / 17 | 17 / 3 |

Sampled prefetches return `x-vercel-cache: MISS`. The matcher at `src/proxy.ts:31` also runs the proxy on prefetches, which the bundled Next.js CSP guide recommends excluding (`node_modules/next/dist/docs/01-app/02-guides/content-security-policy.md:135`). Bytes are small (about 24 KB per page); the cost is invocation count. See section 8.
Fix: disable prefetch on navigation lists, and exclude prefetches from the proxy matcher.

**B10. The review queue fills up and cannot be cleared in CI.**
`workers/sync.py:78` caps the queue at 150 and only evicts `reviewed` entries. The latest run already reports 129 open. `--resolve` (line 179) edits a local file only; the scheduled state lives in the Actions cache and the workflow has no resolve input. After 21 more distinct findings, new ones are not stored in the queue.

**B11. Free-tier budget forecast does not match measurements.**
`docs/FREE_TIER_BUDGET.md` assumes 10 edge requests per page load and 2,000 function invocations; measured loads make 17 to 40 requests. It does not list Vercel Fast Origin Transfer (10 GB), which applies because no HTML is cached. It assumes 8 minutes per CI run; observed runs take 71 to 119 s.

### Low

- **B12. Catalogue review date lags item dates.** `data/seeds/scholarships.json` has `verifiedOn` 2026-11-25 while two items are 2026-11-26. The list header shows Nov 25, and the import writes the catalogue date, not the item date, to `scholarship_catalog.verified_on` (reproduced: only `2026-11-25`).
- **B13. Export after a failed load writes an empty record.** `src/features/workspace/local-record.tsx:27` sets the record to `empty` when stored data fails validation, and "Export backup" (line 94) exports that. The raw data is still in storage but the UI offers no way to rescue it before restore or clear. The profile store behaves the same way.
- **B14. Status history dates are UTC.** `src/features/applications/detail.tsx:89` formats a timestamp with `timeZone: "UTC"`; in Bangladesh a change made between 00:00 and 06:00 shows the previous day.
- **B15. Worker actions use a deprecated runtime.** Run 45693141680 annotation: `actions/checkout@11bd719`, `cache@5a3ec84` and `upload-artifact@ea165f8` target Node 20 and are forced onto Node 24.

## 5. Security

### Findings

| ID | Severity | Finding and evidence | Recommendation |
|---|---|---|---|
| S1 | Medium, conditional | `profiles` and `bookmarks` still grant writes to `authenticated` (`20261125000000_foundation.sql:322,329`) although the product has no accounts. `preferences` has no size limit: locally an `authenticated` role stored 5,000,009 bytes. This is reachable only if hosted Auth sign-up (email or anonymous) is enabled. `supabase/config.jsonc` disables it, but that configures the local stack and the hosted setting is **unverified** | Owner confirms both sign-up switches are off in the dashboard. In a later migration revoke the unused grants. Consistent with the no-accounts decision |
| S2 | Low | Anonymous search is uncached and unthrottled: every distinct `?q=` calls the database and returns the whole catalogue (46,230 bytes locally). A script can consume egress and invocations | Search the cached catalogue in memory; `searchScholarships` already does this when `matchedSlugs` is absent |
| S3 | Low | GitHub: Dependabot alerts disabled (API 403 "disabled"), no branch protection on `main` (404), `allowed_actions: all`, SHA pinning not enforced. `pnpm audit` runs only when CI runs | Enable Dependabot alerts (free). Optionally restrict actions to GitHub-owned |
| S4 | Low | `docs/SECURITY_AND_PRIVACY.md` says to enforce network egress controls independently for workers; the workflows add none. The application allow-list is the only control | Correct the document or accept the residual risk explicitly |

### Reviewed and found sound

- **RLS and grants:** every table has RLS and explicit revokes; `catalog_private` is closed to API roles; import functions are `security definer` with empty `search_path` and execute granted only to `service_role`; read functions are `security invoker`. `supabase/tests/*.sql` passed.
- **Keys:** the runtime rejects anything but a publishable or anon key (`scholarship-data.ts:8-16`). No `NEXT_PUBLIC_` variable exists and the built client bundle contains no Supabase string. The import script requires HTTPS or loopback and refuses redirects.
- **Headers (live):** nonce plus `strict-dynamic` script policy, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'`, HSTS, `nosniff`, `no-referrer`, `X-Frame-Options: DENY`, restricted Permissions-Policy; HTTP redirects with 308. No console errors on the five pages in B9. `/.env` returns 404. Workspace routes send `noindex`.
- **Optional header hardening (proposal):** `includeSubDomains` on HSTS, `Cross-Origin-Opener-Policy`, `upgrade-insecure-requests`.
- **SSRF:** the web app fetches only the configured database URL. The worker allows exact approved URLs, HTTPS 443, no credentials, IP literals or redirects, rejects non-global DNS answers, pins the connection to the checked address with certificate verification, and bounds bytes, time and requests.
- **XSS:** the only `dangerouslySetInnerHTML` is a constant theme script with a nonce. Catalogue URLs are validated as HTTPS without credentials. Visitor text renders as text.
- **Import and export:** size limits checked before reading (1 MiB profile, 5 MB others), Zod validation, strict profile schema. CSV neutralises formula prefixes. ICS escapes separators and newlines. Audio data URLs are restricted by pattern.
- **Malformed input (live):** a 2,000-character query and `sort=__proto__&page=9999999999` return 200; unknown slugs return 404.
- **Actions:** `contents: read` everywhere, default token read-only, `persist-credentials: false`, no repository secrets or variables, all five pinned SHAs match their stated tags.
- **Git history secret scan:** regex scan of `git log --all -p` (346 commits) for Supabase secret and publishable keys, JWTs, access tokens, GitHub, AWS and Vercel tokens, private keys, database URLs with passwords, project URLs, assigned secrets, personal email and phone patterns in file contents: **no matches**. No env or private file was ever tracked (only `.env.example`). Limits: pattern based; no dedicated scanner is installed; commit author metadata was excluded.

## 6. Eligibility engine (spec section 12)

B1 and B5 are the defects. The rest is missing scope, not broken code.

| Requirement | State |
|---|---|
| Mandatory, preferred, alignment, completeness kept separate | Partly. Separate fields exist; preferred qualifications are not listed apart from the one alignment factor |
| Missing data must not inflate scores | Met for missing input (score withheld). Not met for presentation (B1) |
| Five outcome states | Not met: only "unmet", "Needs verification", and an unreachable third (B5) |
| Rule coverage | `mext-research-bangladesh` (citizenship) and `australia-awards-bangladesh` (two mandatory, one factor, plus an English placeholder). The other 18 list requirements as `unknown` |
| Work experience duration and type | Not evaluated. DAAD EPOS (two years) and Chevening (2,800 hours) are always `unknown`. Only the Australia preference reads a self-declared month count |
| No double counting of overlapping jobs | Cannot be assessed: employment is free text without dates |
| Planned publications not counted | Met trivially: publications are never read |
| IELTS, CGPA, degree, discipline, intake, budget | Collected, not used for eligibility (`matching.ts` reads none of IELTS, CGPA, `experienceMonths`, degree, publications, intake, funding preference or budget). Disciplines affect one sort only |
| Per-requirement explanation | Met for rules; unknown items repeat the call text |
| Improvement recommendations | Generic sentences only |
| No admission probability claim | Met |

**Severity high** for the coverage gap, because the page title and form suggest a personal evaluation that mostly does not happen.

Fragility (low): a rule is active only when the record's `verifiedOn` exactly equals the rule's `reviewedOn` (`matching.ts:116-119`). A routine re-review of either award silently disables its rules. The Australia case is covered by a test; the Japan one is not.

## 7. Workers and GitHub Actions (spec section 21)

### Actual history (`gh run list`, `gh run view`, all 12 runs, all successful)

| Workflow | Runs | Trigger | Job time | Billable minutes (each job rounded up) |
|---|---|---|---|---|
| CI | 10 | push | 71 to 119 s | 20 |
| Worker review sync | 2 | manual | 8 and 13 s | 2 |
| Worker validation | 0 | manual | none | 0 |

Total 22 estimated minutes, all on 2026-11-25 (UTC). The rounding is the auditor's calculation; the account billing figure needs a token scope that was not available.

Artifacts: two `worker-review` files of about 13 KB each, expiring 2026-12-03. Cache: 2 entries, 24.7 KB. Both reports show `usage: unmeasured` on the latest run because `WORKER_USAGE_SNAPSHOT` is unset, so the 50/70/80% guard is inactive.

### Adapters, normalisation, database

- One real adapter (`erasmus-mundus`): checks one heading and yields one candidate already in the catalogue. No dates or terms are extracted.
- Deduplication matches candidates to reviewed records by official URL.
- Conditional requests (ETag, Last-Modified), body hashing, backoff, Retry-After, per-source `refresh_days` and run budgets are implemented and unit tested.
- Nothing reaches the database; `catalog_private.worker_runs` and `review_queue` have no writer in the repository.
- There is no coverage view showing active, pending, unsupported and failed sources (spec 21).

### Risks and proposals

- (Medium) The checkpoint lives only in the Actions cache. GitHub documents eviction of entries unused for about 7 days (not re-verified here), the same interval as the cron. A delayed run could lose state and re-baseline, hiding a change.
- (Low) The terms check hashes the whole HTML page, so any markup change stops the only automated source until a human re-approves.
- (Low) Add the approvals and sources with explicit permission before adding schedule frequency.
- (Low) Skip CI for documentation-only pushes.

## 8. Free tier (spec section 3)

Official pages read 2026-11-26.

| Service | Current limit | Observed or measured | Unmeasurable without dashboard access |
|---|---|---|---|
| [Vercel Hobby](https://vercel.com/docs/plans/hobby) | 100 GB fast data transfer, 10 GB fast origin transfer, 1M CDN requests, 1M function invocations, 4 active CPU hours, 360 GB-hours, 100 deployments/day, 1 hour runtime logs. Exceeding a limit pauses the feature, typically for 30 days | HTML compressed 4.5 to 18 KB; all HTML `no-store`, MISS | All current usage, CPU time per request, how proxy plus render are metered |
| [Supabase Free](https://supabase.com/pricing) | 500 MB database, 5 GB egress and 5 GB cached egress, pause after 1 week inactive, 2 active projects, no automatic backups, 50,000 MAU | Local database with seed: 9.4 MB. Catalogue RPC 46 KB | Hosted size, egress, pause state, Auth settings, applied migrations, backups, whether the live site is reading the database or the bundled snapshot for every route |
| [GitHub Free, private repository](https://docs.github.com/en/billing/concepts/product-billing/github-actions) | $12 monthly included compute (about 2,000 standard Linux minutes at $0.006), 500 MB artifacts, 10 GB cache per repository | About 22 minutes, 26 KB artifacts, 25 KB cache | Account-wide usage, spending limit settings |

Illustration, not a measurement: if each of the roughly 28 requests of a desktop `/scholarships` load that reach the server counted as one invocation, 1M invocations would be about 36,000 desktop page loads a month. This is an upper estimate of per-load cost; confirm in the Vercel usage page.

Other risks:
- (Medium) Reading the nonce in `src/app/layout.tsx:14` makes every route dynamic, so even fixed IELTS pages cannot be served from the CDN. Proposal: evaluate a hash or integrity based CSP before changing anything; do not weaken the script policy.
- (Medium) A quiet week pauses the Supabase project. The worker does not touch the database, and the fallback is silent on most pages (B7). Cached reads also reduce real database activity.
- (Low) No backup job exists in the repository; the budget document calls for weekly dumps.
- (Low) No `robots.txt` or sitemap (both 404), so crawl traffic against dynamic pages is unmanaged.

## 9. Query efficiency, bundle and payloads (spec section 23)

| Item | Measured |
|---|---|
| Client JavaScript on `/scholarships` | 11 script files, 740 KB raw, 233 KB compressed |
| Whole build `.next/static` | 892 KB, of which 838 KB JavaScript |
| Zod | Shipped to the browser (a 108 KB chunk, 30 KB gzip, contains it); bookmark buttons on listings import it |
| HTML raw / compressed | `/` 40 / 7 KB, `/scholarships` 78 / 13 KB, `/programs` 107 / 11 KB, `/ielts/resources` 108 / 12 KB, `/my-matches` 77 / 18 KB |
| Seeds | scholarships 61 KB, programmes 37 KB, resources 29 KB |
| Server time, one sample each from the `bom1` edge | 0.24 to 0.40 s; uncached search 0.71 s |

Proposals (none is a current defect):
- (Medium, before data expansion) Both RPCs return the entire catalogue and pages filter in memory. Detail pages load everything to show one record. The academic catalogue is one JSON blob and its page lists are not paginated. Next.js does not cache fetch responses above 2 MB, so growth will eventually remove caching. Add slim list RPCs and per-slug reads before multiplying records.
- (Low) The full-text GIN index only serves the uncached search path.
- (Low) Normalised university, programme and IELTS tables are never populated; the academic import has no transaction wrapper in its migration file and no advisory lock, and the two import calls are not atomic together.
- (Low) The audio recording can take about 3 MB of the browser's storage quota shared with applications and profile.
- (Low) `/meridian.svg` is served with `max-age=0`.

## 10. Recommended order

1. B1 and B5: correct match ordering and outcome states, with tests.
2. B3 and B4: deadline time, zone and tentative state, with boundary tests (ETH closes 2026-11-30, MBZUAI 2026-12-15).
3. S1: owner checks hosted sign-up switches.
4. B7 and B6: show fallback state everywhere; one caching path for search and list.
5. B9 and S2: cut prefetches and uncached search.
6. B2 and B10: label the worker honestly as one-source, add a way to resolve queue items, then approve more sources.
7. B8: archive removed records on import.
8. B11 and B12: correct the budget document and seed date.

## 11. Not verified

- Vercel, Supabase and GitHub dashboards; hosted database contents, grants and Auth settings.
- Behaviour during a real Supabase outage or pause on production.
- A scheduled worker run (none has happened yet).
- Visual, accessibility and mobile layout review, which are outside this report.
