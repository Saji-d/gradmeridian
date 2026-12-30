# GradMeridian product audit

**Audit date:** 2026-11-26  
**Scope:** Improvement Phase A report, based on the [live product audit](audit/live-audit.md), [code/security/worker/free-tier audit](audit/code-audit.md), [data audit](audit/data-audit.md), and its [Nordic candidate batch](audit/nordic-candidates.json). Audit findings describe the audited branch and production observations; those may not be the same deployed revision. This report records findings and does not claim that any fix has shipped.

## Executive summary

No critical issue was found. The most consequential confirmed issues are misleading scholarship-match ordering and alignment, incomplete eligibility coverage, narrow worker coverage with no scheduled execution, and inconsistent or silent data fallbacks. The live UI audit found 16 confirmed issues, mostly medium severity; the data re-check found one unsupported exact date. Proposed product improvements are listed separately below and are not confirmed defects.

The product is designed without accounts or sign-ups. Hosted sign-ups were found enabled with zero users; disabling them is pending owner approval. The site is primarily for its owner in Bangladesh, with one or two friends browsing. No account or synchronization feature is proposed here.

## Current architecture

| Area | Audited implementation |
|---|---|
| Web | Next.js 16.4.6 App Router and React 19.3.1; routes render on demand; deployment region `sin1`; `src/proxy.ts` adds a per-request CSP nonce. |
| Catalogue reads | `src/lib/scholarship-data.ts` reads scholarship and academic catalogues through two Supabase RPCs with 300-second revalidation, falling back to checked-in JSON seeds. Search uses a separate no-store path. |
| Data | 20 scholarships, 25 universities, 39 programmes, 13 countries, 46 IELTS resources, 15 mock tests and 29 registered sources. |
| Visitor state | Browser `localStorage`: profile, applications, bookmarks and IELTS study record, including one audio recording. No user accounts by product decision. |
| Database | Four migrations; RLS on every table; normalized catalogue tables plus publication tables; operator tables in `catalog_private`. The importer uses a service-role key and two RPC calls. |
| Workers and CI | Standard-library Python workers are review-only and do not write to the database. State is held in the Actions cache and reports are artifacts. CI runs on pushes to `main` and pull requests; the local worker review trial schedules Monday, Wednesday and Friday at 10:57 UTC, with manual dispatch on the canonical default branch; another worker workflow is manual. |

## Confirmed feature inventory

Observed in the code and/or exercised in the live audit: scholarship search, filters, sorting and detail pages; countries, universities, programmes and disciplines; bookmarks, comparison and My Matches; profile and settings; applications, documents, calendar and reminders; CSV, ICS and JSON export; IELTS overview, skill pages, short drills, writing and speaking practice, resource library, mock-test list, study plan and progress. Profile, bookmarks, applications and IELTS data support local backup/restore flows. `/admin*` routes are public placeholder pages stating administration is unavailable.

The live audit exercised scholarship pagination, bookmarks, comparison, backup/restore, CSV/ICS handling, microphone permission handling, writing draft persistence, reading practice, and theme persistence. Tested feature behavior is not a claim that every route or browser has been verified.

## Confirmed bugs

Severity is retained from the source audit. Prefixes distinguish findings across audits; “High” in this table does not mean a critical issue was found.

### High

| ID | Finding |
|---|---|
| CA-B1 | My Matches can rank a closed award with a failed mandatory requirement first while showing 100% alignment. Reproduced on the seed data; matching sorts by alignment without first considering closure or mandatory failure. |
| CA-B2 | Scheduled worker automation covers almost none of the tracked sources and has no proven scheduled run. It automates one of 129 tracked links; actual workflow history has only manual review-sync runs. |

### Medium

| ID | Finding |
|---|---|
| CA-B3 | Date-only deadlines are compared against the UTC date; published deadline times/zones are not stored in the database, so the displayed open/closed state can be wrong around a deadline. |
| CA-B4 | Tentative dates can be presented as a normal open window; the current schema has no tentative, rolling, archived or equivalent cycle state. |
| CA-B5 | “Evaluated requirements satisfied” is unreachable. The eligibility engine leaves every applicable award’s full official criteria unknown; even an ideal profile remains “Needs verification.” |
| CA-B6 | Search and unsearched catalogue views can disagree after an import because they use different cache policies; stale-while-revalidate also means 300 seconds is not a strict maximum staleness. |
| CA-B7 | Bundled-seed fallbacks are silent on most routes; academic fallback has no status flag. |
| CA-B8 | Re-importing after a scholarship is removed leaves it publicly readable in normalized tables. Repeat import is otherwise idempotent; a changed cycle label creates an additional cycle. |
| CA-B9 | Production page loads trigger many dynamic requests: 17–40 sampled requests per desktop page, including cache-miss prefetches. |
| CA-B10 | The review queue is capped at 150, the latest report has 129 open entries, and there is no workflow input to resolve cached queue entries. |
| CA-B11 | The free-tier forecast does not match observed request volume, omits Vercel Fast Origin Transfer, and assumes CI runs take longer than the observed 71–119 seconds. |
| LA-B2 | On short pages, the mobile section-menu bar expands into a large blank block; measured at 127–328 px on the sampled calendar view. |
| LA-B3 | Academic-discovery filter controls retain prior values after clearing filters, contradicting the URL and result list. |
| LA-B4 | University and programme search is literal substring matching: it misses diacritic variants, reordered terms and discipline matches. |
| LA-B5 | Profile validation and success messages can appear above the viewport without identifying/focusing the invalid field; no `aria-invalid` is set in the reproduced case. |
| LA-B6 | Focus falls to `<body>` after saving profile, application, writing draft or destination settings because the form remounts. |
| LA-B7 | Overdue incomplete tasks disappear from Reminders, which then reports that nothing is due. |
| LA-B8 | Editing a saved writing draft and navigating away loses the edit without warning; the profile form also lacks a leave warning. |
| LA-B9 | Several displayed source links were confirmed broken, unreachable, or had a TLS-name issue; details and affected records are in the live audit. |

### Low

| ID | Finding |
|---|---|
| CA-B12 | Catalogue verification date can lag item dates; the catalogue header/import reflected 2026-11-25 while two records were verified 2026-11-26. |
| CA-B13 | If local-record validation fails, export can produce an empty record instead of rescuing the raw stored data. The profile store has the same behavior. |
| CA-B14 | Application status-history dates are formatted in UTC, which can display the prior date for Bangladesh changes made before 06:00. |
| CA-B15 | Worker actions in a reported run use a deprecated Node 20 runtime and were forced onto Node 24. |
| LA-B10 | Speaking timer cannot be paused/reset and continues after recording stops or the topic changes. |
| LA-B11 | Destination settings accept a nonexistent two-letter country code and report success, then silently produce no My Matches. |
| LA-B12 | Related programme links can have indistinguishable names because the university is omitted. |
| LA-B13 | Multiple programme pages have duplicate page titles. |
| LA-B14 | Copy/formatting issues include incorrect pluralization, capitalization, raw dates and country codes in visible content. |
| LA-B15 | Scholarship filter submissions include empty query parameters in the URL. |
| LA-B16 | At mobile width, selecting the already-current menu destination does not close the menu. |
| DA-B1 | The audited France Excellence Eiffel seed recorded an exact 2 October 2026 opening date, but the official 2027 call only supports October 2026. The Phase A seed resolves this by leaving the opening date null and retaining the confirmed 6 January 2027 close. |

## Security and privacy

### Findings and follow-up

| ID | Severity | Finding/status |
|---|---|---|
| S1 | Medium, conditional | Unused `authenticated` write grants remain on profiles and bookmarks, and preferences lack a size limit. The earlier code audit could not verify hosted Auth settings. Hosted sign-ups are now reported as enabled with zero users; disabling them is pending owner approval. No setting or migration was changed in this report. |
| S2 | Low | Distinct anonymous search queries are uncached and unthrottled and return the full catalogue. |
| S3 | Low | Dependabot alerts were disabled, branch protection on `main` was absent, GitHub Actions allowed all actions, and SHA pinning was not enforced at the time of the audit. |
| S4 | Low | Security documentation calls for independent worker egress controls that the workflows do not add. |

The audits found RLS on every table, a closed `catalog_private` schema, restricted import-function execution, safe key handling, strong live response headers, bounded and allow-listed worker requests, no identified XSS or SSRF path, validated import/export handling, and no secret-pattern matches in the scanned Git history. The history scan was pattern-based and excluded commit-author metadata; no dedicated scanner was installed. Hosted database contents, grants, migrations and dashboard configuration were not independently inspected in the earlier code audit.

## Design and mobile findings

The sampled live audit found no axe violations, horizontal overflow at tested widths/themes, and working skip link, tab order and visible focus. These results cover the audit matrix, not every route/browser or real assistive technology. Confirmed design/usability defects are LA-B2 through LA-B6 and LA-B12 through LA-B16 above, including the stretched mobile section menu, stale filter controls, inaccessible off-screen save messages and lost keyboard focus.

The live audit also sampled very long pages: My Matches 11,625 px, Programs 6,711 px and Profile 4,328 px at 390 px width. The resource library had 46 entries and no filters; it measured 10,741 px tall at that width. These are improvement opportunities, not confirmed defects.

Coverage limits: no real screen readers, Safari, Firefox, physical phones, real microphone or speech playback were tested. Speech playback was not verified beyond its fallback message. Server outage and error-boundary behavior were not tested.

## Data coverage and scholarship gaps

At the live-audit baseline, before the Phase A seed expansion, the catalogue contained 20 scholarships. Among them: 17 lacked an application URL; 9 lacked a closing date or recorded required documents; 8 lacked English requirements; 7 lacked tuition coverage. The data audit separately counts 19 missing application fees, 14 missing application procedures, 1 missing Bangladesh eligibility field, 1 missing funding type and 2 missing cycle objects. Missing/empty documents mean “not recorded,” not “not required.” Across those baseline records, 11 lacked an opening date, 9 a closing date, and 13 an academic year. Fourteen cycle notes lacked an explicit timezone/UTC offset; this is a completeness signal, not proof the source omitted one.

All 20 baseline records have at least one source and a record-level verification date, but none has structured per-field verification timestamps or machine-readable field-to-source relationships. The Phase A seed now contains nine Nordic records; all 20 baseline slugs remain. Eight Nordic award records were checked against directly read official pages; Tampere returned HTTP 406 and remains `needs_review`. These additions to the bundled seed do not establish that the hosted catalogue has been imported. Chalmers terms were not confirmed; Oulu, LUT and Turku were not checked in that pass.

The live catalogue showed zero scholarships for Sweden and Finland. Other observed gaps: 8/25 universities have no programmes, 8 lack admissions links, 19 have no linked scholarship; 31/39 programmes lack tuition or deadline notes, and 26 lack English requirement or duration; 8/24 disciplines have no programmes. Seven existing scholarship records were independently compared with official pages; one unsupported exact opening date was confirmed as noted above. Unknown facts should remain unknown rather than be inferred from prior cycles or typical requirements.

## University ranking limitations

The live audit found a ranking profile for only one of 25 universities. The data audit found QS numeric data carries CC BY-NC-ND 4.0 conditions; use requires confirming the product’s non-commercial status and avoiding derivatives, or obtaining permission/linking to the official profile. No redistribution licence for THE or ARWU/ShanghaiRanking numeric datasets was verified. Do not scrape or bulk-copy those values without permission. ROR and OpenAlex metadata are not rankings and must not be presented or converted into implied rank. This is a conservative data-use recommendation, not legal advice.

## IELTS learning gaps

The live catalogue has 46 resources, only 2 matching “video,” and 15 mock-test entries. Built-in practice was limited to two questions each for Listening and Reading, one Task 1 and one Task 2 writing prompt, and three Speaking topics. Vocabulary, Grammar and Pronunciation are short routines plus links. The audits identify missing diagnostic depth, individual verified video resources, expanded mock tests and original exercises, structured learning paths, vocabulary revision, and fuller practice workspaces. These are scope gaps, not assertions that existing features are broken.

## Eligibility and matching limits

Only two of 20 awards have active matching rules. The rules read citizenship for MEXT and citizenship, selected requirements and one optional factor for Australia Awards. Most profile inputs—including IELTS, CGPA, degree, budget, intake and work-history detail—do not affect eligibility. DAAD EPOS and Chevening experience requirements remain unknown; employment is free text without dates, so overlap cannot be evaluated. Discipline affects only one sort. The audits classify this as both a high-severity misleading-coverage problem (CA-B1/B5) and a product-scope gap; the current UI should not be interpreted as a complete eligibility evaluation.

## Worker execution and database status

The code audit inspected all 12 recorded GitHub Actions runs: 10 CI push runs, 2 manually triggered worker review-sync runs, and 0 worker-validation runs. The worker review workflow had no scheduled execution in the inspected history; the first cron slot after the audit was 2026-12-01, which was future at audit time. The two manual reports accounted for about 22 estimated billable Linux minutes in total, with account billing unavailable. Reports were about 13 KB each; cache held two entries totaling 24.7 KB. Neither report could measure source usage because `WORKER_USAGE_SNAPSHOT` was unset, leaving the 50/70/80% guard inactive.

One adapter checks one Erasmus Mundus heading and yields a candidate already in the catalogue; it does not extract dates or terms. The worker is review-only, with no database writer in the repository. `catalog_private.worker_runs` and `review_queue` have no writer. Do not equate a green workflow/report with verified scholarship data.

Database facts measured locally: seeded database 9.4 MB; catalogue RPC response 46 KB. The hosted database size, egress, pause state, applied migrations, backups, Auth settings, and whether each production route reads Supabase or the bundled snapshot were not measurable from available access. The free Supabase tier in the audit lists 500 MB database, 5 GB egress plus 5 GB cached egress, pause after one inactive week, two active projects, no automatic backups and 50,000 MAU. The product has no accounts, so the MAU limit is not a reason to add sign-ups.

## Free-tier usage

| Service | Audited free allowance | Known measurement | Not measurable in the audit |
|---|---|---|---|
| Vercel Hobby | 100 GB fast data transfer, 10 GB fast origin transfer, 1M CDN requests, 1M function invocations, 4 active CPU hours, 360 GB-hours, 100 deployments/day and 1 hour runtime logs | HTML compressed 4.5–18 KB; HTML was `no-store` and cache-missed. Sampled page loads generated 17–40 requests at desktop widths. | Current account usage, CPU/request, and metering of proxy versus render. |
| Supabase Free | 500 MB database, 5 GB egress plus 5 GB cached egress, pause after one inactive week, two active projects, no automatic backups, 50,000 MAU | Local seeded DB 9.4 MB; RPC 46 KB. | Hosted size/egress, pause state, Auth settings, migrations, backups and live read/fallback path. |
| GitHub Free, private repository | $12 monthly included compute (about 2,000 standard Linux minutes), 500 MB artifacts and 10 GB cache per repository | About 22 estimated minutes; 26 KB artifacts and 25 KB cache (rounded measurements in the audit). | Account-wide use and spending-limit settings. |

The estimate that roughly 28 server-reaching requests on a desktop scholarship-page load would imply about 36,000 loads per one million invocations is illustrative, not a usage measurement. Actual current usage for all three services remains unmeasured without account dashboards. A quiet week may pause the database; no database backup job exists in the repository; robots.txt and sitemap returned 404 during the audit.

## Proposed improvements (not confirmed defects)

The live audit proposes:

- **High:** make profile alignment use and disclose the fields it actually evaluates; give scholarship cards clear status, deadline, key eligibility/funding facts and verification date, with closed awards hidden or demoted by default.
- **Medium:** active filter chips and result counts; more useful university/programme data and informative comparisons; resource-library and mock-test filters; a personal-data dashboard; connect catalogue opportunities to application tracking; shorten long pages; global search/breadcrumbs; unified backup/restore.
- **Low:** confirm/undo for destructive local actions; navigation loading feedback; richer application CSV; clearer bookmark/compare focus behavior; larger standalone touch links; plain application-window labels.

The code audit also proposes consistent fallback indicators and cache behavior, trimming prefetch/proxy cost, making worker coverage/queue operation honest and usable, aligning free-tier budgets with measurements, and preparing slimmer catalogue reads before data grows. The data audit recommends preserving null unknowns, tracking per-field provenance/dates, adding cycle status and deadline timezones where officially available, correcting unsupported precision and manually verifying candidate sources before automating them. These are proposals; this report records no implementation.

## Phase A report status

- **Implemented fixes:** the Phase A application/data changes are present in this worktree but have not been deployed.
- **Newly verified records:** nine Nordic records were added to the seed while retaining all 20 baseline slugs; eight are checked against directly read official pages, and Tampere alone remains `needs_review`.
- **Tests and checks:** this independent re-verification is recorded below. Earlier audit checks are time-bounded to the audited branch and are not substitutes for the results below.
- **Screenshots:** existing live-audit evidence is in [audit/screenshots](audit/screenshots/); screenshot sampling is not a full-matrix visual review.
- **Independent review:** the supplied audits did not include a separate review; the verification below is this independent re-review.
- **Commits/deployment:** none are claimed by this documentation report; audit states nothing remote was modified.
- **Known blocker:** owner approval is pending before disabling hosted sign-ups. Dashboard-dependent usage and database facts remain unmeasurable without access.

## Audit sources

- [Live audit](audit/live-audit.md)
- [Code, security, data-integrity, worker and free-tier audit](audit/code-audit.md)
- [Nordic scholarship research and seed data audit](audit/data-audit.md)
- [Nordic candidate records](audit/nordic-candidates.json)
- The historical improvement specification was private and is not included in this public repository.

## Verification of Phase A fixes

The confirmed-bugs table above records findings from the earlier live and code audits, not a current defect inventory. This re-verification confirms the worktree fixes for CA-B1, CA-B3, CA-B8, CA-B12–CA-B14, LA-B11, LA-B15, LA-B16 and DA-B1. CA-B8 and CA-B12 require the migration to be applied before their database behavior is active. Other findings above were not verified as fixed here; see [Implementation status](IMPLEMENTATION_STATUS.md) for explicitly deferred work.

**Review scope and deployment compatibility.** The current seed has 29 rows; all 20 slugs from `HEAD:data/seeds/scholarships.json` remain and nine are new. The deployed-before-migration compatibility path was checked using only a local PostgreSQL instance: the prior catalog migration's `read_scholarship_catalog(search_terms text[] default '{}')` serves the old 20-row shape without the new migration, and the current application schema accepts that response. The code calls the RPC without arguments and treats the added deadline fields as optional. No hosted database, deployment, Vercel, or importer command was used.

**Migration.** The migration contains only trigger/function creation and privilege revocations; it does not drop or rewrite tables or rows. In the local database check, the baseline 20 rows and their cycle history remained intact across the migration, and the new trigger behaviors passed the SQL tests. The importer was not run against a hosted service; local checks exercise the legacy state before applying the migration and the import after migration.

**UI, ranking and dates.** Desktop and Pixel 7 Playwright coverage passed without changing expected assertions or removing profile behavior. The mobile cases navigate through the mobile section menu, and the app closes it after a link selection. Dhaka date rollover, date-only deadlines, provider-zone timed deadlines, DST offset changes, invalid/repeated local wall times, sorting by deadlines, and open/ineligible/closed match tiers have focused tests. Impossible or ambiguous provider wall-clock deadlines are now rejected at schema validation instead of being silently shifted.

**Data verification.** The two SI award pages were read directly, confirming the 2027 window and 14:59 CET close; both retain full tuition and the listed living/travel benefits, with their distinct eligibility conditions. KTH, Uppsala, Lund, Linköping, Aalto and Helsinki pages were also read directly and checked for their current window, coverage and key applicant limits. Aalto's alternate pages first returned HTTP 406, but its canonical scholarship and application pages were readable and confirm the current record; Tampere's official tuition and application pages returned HTTP 406, so that record alone remains `needs_review`. See the [spot-check record](audit/data-audit.md#independent-official-page-spot-check).

**Privacy and documentation.** Changed/new text and images were scanned for secrets and personal-data indicators; none were identified. Counts and scope now distinguish the audited live baseline of 20 from the 29-record local seed, and distinguish implemented fixes, Tampere as the sole unverified Nordic record, and items deferred or awaiting operator action.

**Validation.** `pnpm lint`, `pnpm typecheck`, 39 Vitest tests, all 24 Playwright tests (including Desktop Chrome and Pixel 7), the env-free isolated production build, `pnpm audit` (no known vulnerabilities), Python seed validation and 24 Python tests, and `scripts/check-migrations.sh` all passed. These checks ran on Node 26.13.1 although the package declares Node 24.x. The deployed application and hosted database remain unverified; Tampere alone still needs direct official-page confirmation before its status can be upgraded.
