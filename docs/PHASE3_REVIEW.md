# Phase 3 verification

Local review on 2026-11-25 on branch `phase-3`. Phase 3 adds country, university and master’s programme discovery, with 25 universities across 13 destinations and 39 programmes. The discipline explorer lists all 24 categories and shows coverage as actual programme counts. The university and programme explorers support shareable filters, browser bookmarks and comparisons of up to three entries of the same type.

## Evidence and ranking permissions

The expansion uses institution pages, graduate directories and national education directories. Some new university entries establish identity and website only. New programme records carry only the facts covered by their source. The academic registries record a verification date per item. Credit counts use institution-specific scales. [Source review](research/universities.md).

KTH demonstrates separate link-only records for QS, Times Higher Education and ShanghaiRanking. Each record has a provider, edition family, official profile, verification date and written licence basis. The checked-in catalogue publishes no rank values. Leiden Open Edition publishes results under CC0, but no values from a specific release and indicator were imported in this phase. [Leiden Open Edition resources](https://open.leidenranking.com/resources).

Six university records link to seven reviewed scholarship records. Programme pages surface that institution-level information with a reminder to check programme eligibility on the award page.

## Local results

- The disposable PostgreSQL migration and RLS suite passed. On local Supabase, the new migration applied and the academic SQL permission checks passed.
- Two imports each published 18 scholarships, 25 universities and 39 programmes. The academic payload fingerprint and row version stayed identical. Anonymous API output matched the JSON seed exactly and anonymous import was denied.
- Lint, typecheck and seven unit tests passed on Node 24.22.3. The offline worker validation and nine Python tests passed.
- Production builds and all nine Chromium tests passed with the checked-in JSON and with the local Supabase configuration. Desktop and mobile screenshots were reviewed. The 390 px comparison table scrolls within its labelled region without horizontal page overflow. [Screenshots](screenshots/).
- Dependency audit reported no known vulnerabilities.
- The initial shutdown discarded the disposable local volume. I then started a fresh local stack, applied all three migrations, republished the checked-in data and stopped Supabase with backup enabled. The original local volume was replaced from the repository seeds.

## Coverage boundaries

The academic snapshot is the public read model. The original normalized university, programme and academic relationship tables are available for future ingestion and remain unchanged. Scholarship and academic publication use separate transactions.

Numeric rank and tuition ranges, comparable English thresholds, application-status and fully funded programme filters need structured evidence with comparable units, cycles and eligibility. Some disciplines have no programme records. Programme-specific award eligibility, country cost comparisons, post-study work and personal matching are pending. Review-source URLs may point to a programme directory when that directory established the recorded facts.

## Proposed commit groups

1. `feat: publish the academic catalogue` for curated seeds, validation, Supabase migration, import and RLS tests.
2. `feat: add university and programme discovery` for catalogue reads, filters, details, comparison, bookmarks and app tests.
3. `docs: record phase 3 verification` for status, runbook, changelog, CI and screenshots.

## Independent review

### Upgrade and release order

- Started an isolated local Supabase project with only migrations `20261125000000` and `20261125010000`. The previous importer published 18 scholarships. The academic RPC returned HTTP 404 in this state. The Phase 3 production build and all nine Chromium tests passed against it, using database scholarships and the checked-in academic JSON.
- Applied only `20261125020000` through the local migration CLI. All eight pre-existing scholarship table counts and content hashes matched before and after. The academic table started empty. The app can therefore deploy before the migration with valid existing app credentials. Apply the migration before running the Phase 3 importer.
- All SQL permission suites passed on the populated Supabase project and in the disposable PostgreSQL runner. Scoped earlier fixtures to their own records so they run against seeded tables. Anonymous and authenticated roles can read the academic snapshot and lack import privileges. Anonymous API import returned HTTP 401. The academic SQL test also rejects a rank sent by the service importer with an unsupported CC0 label.
- Both Phase 3 imports published 18 scholarships, 25 universities and 39 programmes. Scholarship content and counts matched across both runs, and the academic payload hash and physical row version matched. The anonymous published payloads matched the seed JSON across all three registries after sorting scholarship records by slug. During the post-publication browser run, the API logged successful academic reads.
- Lint, typecheck and eight unit tests passed on Node 24.22.3. Production builds passed with JSON and with local Supabase configuration. Nine Chromium tests passed in each of three states: JSON only, Supabase before the academic migration, and Supabase after publication. Python validation, the dry run, nine Python unit tests and the dependency audit passed. The 390 px comparison stayed within the page width and the labelled scroll region received keyboard focus. Checking an item no longer inserts the comparison table above the focused control. Tests also verified bookmark removal. Refreshed the desktop and mobile screenshots. [Screenshots](screenshots/).
- The isolated Supabase stack was stopped. An initial build from the repository advertised automatically loading its local dotenv file and was stopped during TypeScript before page-data collection. All completed builds and browser runs used a separate copy without that file. A targeted scan of changed text files and the two screenshots found no credential values or private profile data. The ranking research contains THE’s published permissions contact.

### Official-source spot checks

| Record | Verified result |
| --- | --- |
| KTH Machine Learning | MSc, two years, 120 ECTS, English, 15 January deadline for August 2027 entry and SEK 385,000 full tuition for fee-paying applicants. [Programme](https://www.kth.se/en/studies/master/machine-learning) · [Fees](https://www.kth.se/en/studies/master/machine-learning/fees-machine-learning-1.909974) |
| Aalto Industrial Engineering and Management | MSc (Technology), two years, 120 ECTS and English. [Programme](https://www.aalto.fi/en/study-options/industrial-engineering-and-management-master-of-science-technology) |
| Oxford Advanced Computer Science | MSc, 12 months, higher English level and 6 January 2027 at noon UK time for 2027–28. [Programme](https://www.ox.ac.uk/admissions/graduate/courses/msc-advanced-computer-science) |
| Cambridge Machine Learning and Machine Intelligence | MPhil, 11 months. The central directory returned HTTP 403 during the check. The official Engineering programme site confirmed the record. [Programme](https://www.mlmi.eng.cam.ac.uk/about-programme) |
| Saarland Computer Science | MSc, 120 CP and C1 English. A medium-of-instruction statement is insufficient. [Programme](https://www.uni-saarland.de/en/study/programmes/master/informatics.html) |
| ETH Zurich Data Science and Robotics, Systems and Control | Data Science has 120 ECTS. Corrected Robotics from 120 to 90 ECTS. [Official degree directory](https://ethz.ch/en/studies/master/degree-programmes/engineering-sciences.html) |
| MBZUAI master’s programmes | Replaced six alumni URLs with the current master’s directory. Updated the Computer Vision, Machine Learning and Natural Language Processing names to identify their Artificial Intelligence concentrations. [Official master’s directory](https://mbzuai.ac.ae/academics/msc-programs) |

Rechecked the published QS, THE and ShanghaiRanking permissions references and the Leiden Open Edition release licence. The application schema, importer and public snapshot restrict this release to provider links. Publishing Leiden values would require identifying a release and indicator in the records. [QS copyright](https://www.topuniversities.com/data-copyright) · [THE terms](https://www.timeshighereducation.com/website-terms-of-use) · [ShanghaiRanking copyright history](https://www.shanghairanking.com/about-sr) · [Leiden results](https://open.leidenranking.com/resources).

The official-source spot checks covered the records listed above. Country cost comparison, quantitative ranking filters, programme-specific funding eligibility and account-backed bookmarks remain pending. The original three commit groups still apply. Include the fixture changes with the migration tests and the comparison changes with discovery.
