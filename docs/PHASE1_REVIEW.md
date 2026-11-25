# GradMeridian Phase 1 review

Reviewed locally on 2026-11-25 against the Phase 1 acceptance criteria and security requirements. The application reads curated JSON. PostgreSQL policies and Python worker checks are verified independently. No cloud deployment or account changes were made.

## Findings

| Severity | Disposition | Finding |
| --- | --- | --- |
| High | None identified | Phase 1 exposes public catalog routes and explicit unavailable pages. There is no runtime private data, application admin operation, live ingestion entry point, or service credential. |
| Medium | Fixed | The migration revoked table access but left identity sequence grants to provider defaults. Supabase's public-schema defaults grant API roles sequence access. The migration now explicitly revokes grants on its eight public identity sequences and denies service-role access to the private schema. The local fixture models the default grants and tests the result. [Supabase Postgres initialization](https://github.com/supabase/postgres/blob/develop/migrations/db/init-scripts/00000000000000-initial-schema.sql) |
| Medium | Fixed | Six installed package versions required exceptions to pnpm's default release-age policy. Replaced the four direct pins and the two corresponding Vitest transitive versions, regenerated the lockfile and removed the CI exception. A clean install with an empty store passed. Local pnpm configuration had no exception. |
| Medium | Fixed in deployment design | Vercel Hobby terms permit model training and related sharing on submitted content unless opted out. The deployment and free-tier docs now require verification of the team settings opt-out before content goes to Vercel. Deployment settings remain unverified because Phase 1 is local. [Vercel terms, sections 3–4](https://vercel.com/legal/terms) |
| Medium | Fixed | Dashboard dates hid qualifiers such as tentative, programme-specific, and institution-only. The cards now show the cycle notes alongside the dates. Campus France's English Eiffel announcement contains conflicting dates. The seed now links to the regional official announcement that corroborates the 6 January institutional deadline, with the institutional programme page as supporting evidence. Also removed an unnecessary tracking parameter. [Regional call](https://www.roumanie.campusfrance.org/appel-a-candidatures-france-excellence-eiffel-2027), [institutional programme page](https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program) |
| Low | Fixed | Added an explicit ignore rule for the raw portfolio filename, including if it is copied outside the ignored private directory. |
| Low | Fixed | README and implementation status now describe the filters, detail pages, seed-backed runtime, and pending runtime database and ingestion integration. Testing docs include the audit and Chromium commands. |
| Low | Open tooling maintenance | ESLint 9 is deprecated. The pinned Next.js ESLint config installs import and accessibility plugins whose published peer requirements stop at ESLint 9. Keep the verified lint setup until the config supports a compatible upgrade. |
| Low | Open before live ingestion | The internal fetch helper enforces body size, request timeouts and elapsed time between reads. DNS and incremental HTTP headers can outlast the elapsed-time target. Keep the CLI and CI offline until a hard process deadline and egress controls are in place, as already documented in the worker design. |

## Reviewed boundaries

- **Application and UI.** The shared App Router shell serves Study Abroad and IELTS. Search, filters, theme controls, internal navigation and placeholder return links have real destinations and behavior. Future workflows identify themselves as unavailable. The route map distinguishes unavailable features from nonexistent catalog entries. The reviewed surfaces have labeled controls, visible focus styles, a skip link, responsive navigation and source labels. Browser checks cover navigation, empty search, unknown routes and both themes. Keyboard checks cover skip-to-content and mobile navigation.
- **HTTP and CI.** Production sends a fresh CSP nonce matching the rendered theme script, enforces a restrictive policy, and sets HSTS, MIME sniffing protection, referrer and permissions policy, clickjacking protection, and private route no-store/noindex directives. The nonce requires request-time rendering. GitHub workflows use read-only contents permission, commit-pinned actions and no persisted checkout credentials. CI runs on PRs and main pushes with bounded runtime and cancellation. The worker workflow is manually triggered and offline.
- **Database.** Every foundation table enables RLS. Catalog tables grant read access, profiles and bookmarks are scoped by authenticated owner, and the private provenance schema denies API access. Foreign keys preserve scholarship-cycle relationships and prevent evidence from referring to a cycle from another scholarship. Scholarship destination codes intentionally accommodate partial country coverage in the seed catalog. The test uses PostgreSQL 17 with Supabase-style roles and default grants. Auth and Data API integration require a later runtime and were outside this check.
- **Fetcher.** The internal helper checks reviewed permission, HTTPS with the default port, source host and path, and redirect scope. It pins a global DNS result to the TLS connection, validates the TLS hostname and checks robots rules on each hop. Byte and MIME limits apply before returning content. No network path is exposed by the CLI or workflows. Worker tests use fixture transports.
- **Cost.** The local build needs no cloud resources, accounts or service keys. No cron task, paid add-on, external AI integration or paid infrastructure is configured. Hosted use remains a plan with provider eligibility, budget configuration and measured quotas pending. [Vercel pricing](https://vercel.com/pricing), [Supabase pricing](https://supabase.com/pricing), [GitHub included usage](https://docs.github.com/en/billing/reference/product-usage-included)

## Scholarship spot checks

| Seed | Confirmed fact | Official evidence |
| --- | --- | --- |
| DAAD EPOS | At least two years of relevant post-degree professional experience and a €992 monthly graduate rate. The current course list individualizes dates. | [DAAD listing](https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777) |
| Erasmus Mundus Joint Masters | Final-year bachelor’s students may apply if they graduate before the programme starts. Applications go through individual consortia. | [European Commission Erasmus+](https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters) |
| Chevening Bangladesh | The 2027/28 cycle is closed, and the eligible course guidance specifies one-year taught UK master’s courses. | [Chevening Bangladesh](https://www.chevening.org/scholarship/bangladesh/) |
| Stipendium Hungaricum | The historical 2026/27 deadline was 15 January 2026 at 14:00 CET. | [Tempus Public Foundation announcement](https://stipendiumhungaricum.hu/news/application-is-on-for-the-2026-2027-stipendium-hungaricum-scholarship/) |
| ETH Zurich ESOP | The tuition waiver is for the regular programme duration and the stipend becomes CHF 13,500 per semester from autumn 2027. | [ETH Zurich student portal](https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html/) |
| KAUST Fellowship | Full tuition and bench fees, and a stipend totalling USD 20,000 per year for MS students. External funding can affect eligibility. | [KAUST admissions](https://admissions.kaust.edu.sa/fees-funding) |
| Oxford Clarendon | Eligible applicants applying by their course's December or January funding deadline are considered automatically. Full course fees include overseas fee status. | [University of Oxford](https://www.ox.ac.uk/admissions/graduate/fees-and-funding/funding/clarendon/applicants) |
| France Excellence Eiffel | Campus France's 6 January 2027 deadline applies to institutions. The 2027 regulations support a €1,200 monthly master's stipend. | [Institutional call](https://www.roumanie.campusfrance.org/appel-a-candidatures-france-excellence-eiffel-2027), [2027 regulations](https://www.bolivie.campusfrance.org/system/files/medias/documents/2026-10/reglementation_bourse_eiffel_2027.pdf) |

This sample verifies the listed claims and preserves cycle scope. It does not exhaustively re-verify the catalog or resolve every gap recorded in the seeds.

## Verification results

Ran on Node 24.22.3 and pnpm 12.23.0.

| Command or check | Observed result |
| --- | --- |
| `pnpm install --lockfile-only` | Original lockfile was rejected for six recent releases. Regenerating from the revised manifest passed. The lockfile diff changed only the six affected versions and related peer resolutions. |
| `pnpm install --frozen-lockfile --store-dir <empty-store>` | Passed in a fresh directory with only the manifest and regenerated lockfile. Downloaded 383 packages, reused zero, and passed the supply-chain policy. A second frozen install in the project passed. |
| `pnpm audit` | Passed, zero known vulnerabilities reported. The install reported one deprecated direct dev dependency, ESLint 9. |
| `pnpm lint` and `pnpm typecheck` | Passed, including generated Next.js route types. |
| `pnpm test` | Passed, 3 tests. |
| `pnpm build` | Passed. The HTML routes render dynamically and the app icon is static. |
| `pnpm test:e2e` | Passed, 4 Chromium tests against the production build. Verified matching CSP nonce, a fresh nonce on reload, persisted theme, keyboard skip navigation, catalog search, route behavior and private-route headers. |
| Chromium visual review | Reviewed wide Study Abroad and narrow IELTS in light and dark modes. Captured all four views. Five public routes had no horizontal overflow at 320 px. No screen reader audit was run. [Screenshots](screenshots/) |
| `python3 -m unittest discover -s workers/tests -v` | Passed, 9 tests. |
| `python3 -m workers --source erasmus-plus` | Passed, registry and seed validation with offline fetch planning. |
| `./scripts/check-migrations.sh` | Passed under Docker PostgreSQL 17, including owner isolation, public catalog access, retained cycles, default-grant revocation and RLS on all foundation tables. No container from the check remained. |
| `git status --porcelain -uall` candidate scan | Inspected all 90 candidate files with credential, local-path, contact and personal-data patterns. Checked four PNGs visually and with OCR and comment metadata. Flagged text was public institutional contact information, document requirements, safety guidance or synthetic fixtures. No secret or private profile content was identified. Both prohibited private inputs were excluded and unopened. |

The existing code makes loading, empty, error and unavailable states explicit. Empty and unavailable states were exercised in Chromium. A production render fault was not injected. Remote GitHub Actions and hosted runtime checks were outside the local review.

## Suggested initial commits

| Conventional commit | File groups |
| --- | --- |
| `chore: establish Phase 1 repository and CI` | Root tooling and policy files, dependency manifest and lockfile, `.github/`, `.env.example`, `.gitignore`, TypeScript, lint, build and test configuration |
| `feat: add curated academic and IELTS seed catalogs` | `data/`, data-source and subject research docs |
| `feat: add Postgres foundation and offline worker validation` | `supabase/`, `scripts/`, `workers/`, database, pipeline and worker docs |
| `feat: build the seed-backed Study Abroad and IELTS app` | `src/`, `public/`, `tests/`, UI guidelines and screenshots |
| `docs: record Phase 1 architecture and verification` | README and remaining product, architecture, security, cost, deployment, testing and review docs |
