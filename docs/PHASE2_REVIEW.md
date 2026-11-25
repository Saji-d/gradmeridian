# Phase 2 verification

Local review on 2026-11-25 on branch `phase-2`, based on Phase 1 commit `db94cc4`. Used Node 24.22.3, pnpm 12.23.0 and Supabase CLI 3.4.0 with Docker.

## Official source review

Rechecked award terms, admission windows or eligibility in the existing 15 records against providers, published calls or official corroborating sources. Each of the 18 records carries its review date and source coverage. Scope and gaps remain explicit. The check focused on the decision-relevant facts below.

| Award | Reviewed evidence |
| --- | --- |
| DAAD EPOS | Relevant work experience after the first degree, €992 graduate stipend and course-specific dates. [DAAD](https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database?detail=50076777) |
| Erasmus Mundus Joint Masters | Final-year students can apply if they complete the degree before the programme starts. [European Commission](https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters) |
| Chevening Bangladesh and Commonwealth Master's | Both 2027/28 calls are closed. The Commonwealth commission published a 20 October deadline at 16:00 BST and nominators can set earlier deadlines. [Chevening](https://www.chevening.org/scholarship/bangladesh/), [Commonwealth Scholarship Commission](https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/) |
| Italy MAECI and Stipendium Hungaricum | The Bangladesh Italian embassy confirms the 26 March 2026 application date. The Hungarian foundation confirms 15 January 2026 at 14:00 CET for its 2026/27 call. [Embassy of Italy](https://ambdhaka.esteri.it/en/news/dall_ambasciata/2026/03/italian-government-study-grants-for-foreign-and-italian-students-residing-abroad-a-y-2026-2027/), [Tempus Public Foundation](https://stipendiumhungaricum.hu/news/application-is-on-for-the-2026-2027-stipendium-hungaricum-scholarship/) |
| Japan MEXT and Global Korea Scholarship | MEXT's 2027 Bangladesh research-student call is closed. Korea's Bangladesh announcement identifies the 12 to 25 February embassy application window. [Embassy of Japan](https://www.bd.emb-japan.go.jp/itpr_ja/00_000706.html), [Embassy of the Republic of Korea](https://overseas.mofa.go.kr/bd-en/brd/m_2124/view.do?seq=760090) |
| Türkiye Scholarships | The dated 2026 announcement identifies the application window and master’s eligibility. [2026 call](https://turkiyeburslari.gov.tr/announcements/turkiye-scholarships-2026-applications-121) |
| France Excellence Eiffel | Campus France confirms 2 October 2026 through 6 January 2027 for the institutional campaign. French institutions set their own applicant deadlines. The regulations confirm the €1,200 monthly master’s stipend. [Official programme and timeline](https://www.campusfrance.org/fr/le-programme-de-bourses-france-excellence-eiffel), [2027 regulations](https://www.bolivie.campusfrance.org/system/files/medias/documents/2026-10/reglementation_bourse_eiffel_2027.pdf) |
| ETH Zurich ESOP and Oxford Clarendon | ETH confirms the waiver and CHF 13,500 award per semester from autumn 2027. Oxford confirms course-specific automatic consideration and full course fees. [ETH Zurich](https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html/), [University of Oxford](https://www.ox.ac.uk/admissions/graduate/fees-and-funding/funding/clarendon/applicants) |
| Australia Awards Bangladesh | The 2027 intake sheet confirms the 2026 historical window, target groups and English thresholds. [Australian DFAT](https://www.dfat.gov.au/sites/default/files/australia-awards-bangladesh-information-for-intake.pdf) |
| MBZUAI MSc and KAUST | MBZUAI confirms programme-specific dates, funding and an AED 200 application fee with stated waivers. KAUST verifies the master’s stipend and the tentative Fall 2027 dates. [MBZUAI](https://mbzuai.ac.ae/admissions/graduate-masters-admissions/), [KAUST funding](https://admissions.kaust.edu.sa/fees-funding), [KAUST timeline](https://admissions.kaust.edu.sa/how-to-apply/admission-timelines) |
| Gates Cambridge international round | Added the 2027/28 international award. Verified full-cost coverage, eligible postgraduate levels and the course funding deadline rule. [Cambridge Funding Search](https://www.student-funding.cam.ac.uk/fund/gates-cambridge-scholarship-2026) |
| Cambridge Trust Masters Studentship | Added international tuition funding for qualifying one-year courses and kept living costs unverified. [Cambridge Trust](https://www.cambridgetrust.org/scholarship/cambridge-masters-studentship-international/) |
| UBC Mastercard Foundation Scholars Program | Added the Winter 2027 graduate call and its Africa citizenship or refugee requirement. The current programme lists covered expense categories. The seed leaves the funding classification, tuition percentage and closing date unset. [UBC graduate funding](https://mastercardfdn.scholars.ubc.ca/graduate-admissions/), [UBC application criteria](https://mastercardfdn.scholars.ubc.ca/graduate-admissions/graduate-admissions-2/) |

## Local results

| Check | Result |
| --- | --- |
| `pnpm lint`, `pnpm typecheck`, `pnpm test` | Passed. Four unit tests, including combined filters, prefix search, malformed catalogues and deadline boundaries |
| `pnpm audit` | Passed. No known vulnerabilities |
| `pnpm build` and `pnpm test:e2e` | Passed in JSON and local Supabase modes. Six Chromium tests in each mode |
| Offline Python tests and `python3 -m workers --source erasmus-plus` | Passed. Nine Python tests and the offline registry and seed check |
| `./scripts/check-migrations.sh` | Passed on disposable PostgreSQL 17 with RLS, owner isolation, repeat import and cycle rollover checks |
| Local Supabase migration and Data API | Both migrations applied. SQL policy tests passed on Supabase PostgreSQL, public reads used the anonymous role, and anonymous publication and private evidence reads were denied |
| `pnpm import:scholarships` twice on local Supabase | Each run published 18 records. The published record and normalized-row fingerprint stayed identical. The API snapshot matched the JSON exactly, and PostgreSQL prefix searches returned the expected match and empty results |
| Database loading and recovery | A controlled local HTTP 503 produced the loading and error states. After recovery, the retry control fetched and rendered 18 records |
| Responsive review | Chromium covered navigation, filter URLs, bookmark persistence and the compare table. Rendered 1440 px desktop and 390 px mobile views and checked for horizontal page overflow. [Screenshots](screenshots/) |

The first browser run caught a card-wide link overlay intercepting the comparison checkbox. The updated controls passed in both runtime modes. The SQL tests caught an operator precedence error in the search text fallback, which was corrected before the final import and API checks. A controlled outage also showed that the original error boundary reset retained a failed server response. The recovery button now re-fetches it.

## Remaining boundaries

The public detail renders the currently published cycle and its latest review. Historical rows and dated evidence remain in PostgreSQL. The programme- and country-level source gaps are documented in each award and in the [implementation status](IMPLEMENTATION_STATUS.md). Accounts, eligibility scoring, scheduled ingestion and hosted deployment remain pending. A screen reader audit and hosted verification are outside the local checks.

## Suggested commit groups

| Commit | Files |
| --- | --- |
| `feat: publish reviewed scholarships to Supabase` | Scholarship seed and shared schemas, source text and importer, Supabase config and migrations, SQL tests, offline validation and environment example and disposable migration runner |
| `feat: add scholarship discovery and comparison` | Application data access, scholarship search and routes, country views, bookmarks, comparison, styles and frontend tests |
| `docs: record Phase 2 operations and verification` | CI updates, project docs, changelog and screenshots |

## Independent review

The app now rejects a secret key or a legacy service-role token placed in its publishable-key setting before issuing a database request. The only service-key reader is the operator import script. The bookmark toggle now uses a consistent visible and accessible label with `aria-pressed`. Stored values are checked for slug format and duplicates, and the mobile browser test recovers from malformed storage using the keyboard.

The anonymous Data API returned the published snapshot and normalized scholarship identities. It denied direct catalogue deletion, import RPC execution, access to the raw search text, profiles and server-side bookmarks, and requests for the private evidence schema. Older normalized scholarship and cycle rows remain publicly readable even when the snapshot changes. The database documentation now states that explicitly. Both migrations and SQL policy suites passed on a fresh local Supabase instance and disposable PostgreSQL 17. An import with the local secret key followed by a legacy service-role import published 18 records each time and produced the same content fingerprint across the snapshot, cycles, child rows and private evidence. The anonymous snapshot equaled the JSON after sorting on slug. An intersected prefix query found Erasmus Mundus, and an unmatched term returned no results.

| Spot check | Independent result |
| --- | --- |
| Gates Cambridge international round | Cambridge's 2027/28 listing confirmed full-cost funding, eligible Master's and PhD routes, and course-specific deadlines. [Cambridge Funding Search](https://www.student-funding.cam.ac.uk/fund/gates-cambridge-scholarship-2026) |
| Cambridge Trust Masters Studentship | The Trust confirmed international tuition, the MASt college fee, the prior-degree restriction, and the course funding deadline. [Cambridge Trust](https://www.cambridgetrust.org/scholarship/cambridge-masters-studentship-international/) |
| UBC Mastercard Foundation Scholars Program | Indexed text from UBC confirmed the Winter 2027 opening and citizenship or refugee requirements. It also identified a missing age cap, now recorded in the seed. Direct page access served a browser verification screen, so the independent finding relies on indexed official text. [UBC admissions](https://mastercardfdn.scholars.ubc.ca/graduate-admissions/graduate-admissions-2/) |
| Erasmus Mundus Joint Masters | The Commission confirmed direct applications to the chosen programme and eligibility for final-year bachelor's students who graduate before the programme starts. [European Commission](https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters) |
| ETH Zurich ESOP | ETH confirmed the November 2026 window, tuition waiver and CHF 13,500 per semester from autumn 2027. [ETH Zurich](https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html/) |
| Oxford Clarendon | Oxford confirmed automatic consideration at the relevant December or January deadline, full course fees and different support by mode of study. [Oxford](https://www.ox.ac.uk/admissions/graduate/fees-and-funding/funding/clarendon/applicants) |

The hosted runbook now uses the pinned CLI's documented `db push --remote` option and explains the Vercel environment scope and redeploy requirement. Hosted setup remains an operator step. The changed text files and screenshot text scan showed no credential or personal-data matches. The manual source check covers the six awards above, and the browser checks cover keyboard and mobile interactions without a dedicated screen-reader audit. The suggested commit groups above still apply.

The final rerun passed lint, typecheck, four unit tests, the production build, six Chromium tests in JSON mode and six in local Supabase mode, the offline Python seed check and nine Python tests. The audit reported no known vulnerabilities. Production rejected both local privileged key formats before making a request. The generated server and client JavaScript contained neither the service-key variable name nor the import RPC name. The local Supabase stack was stopped after verification.
