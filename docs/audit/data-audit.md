# Nordic scholarship research and seed data audit

**Checked:** 2026-11-26  
**Scope:** Improvement Spec sections 6, 8, 9 and 22; the 20 records in `data/seeds/scholarships.json`; official Nordic university and government pages only for the candidate batch.

## Nordic candidate batch

`nordic-candidates.json` contains nine candidate records for the 2027/28 or autumn 2027 cycle: Swedish Institute Global Professionals and Pioneering Women in STEM; KTH; Uppsala; Lund; Linköping; Aalto; Helsinki; and Tampere. All records use the existing scholarship-item keys and the existing citation shape (`sources` entries with `url` and `covers`). Each record's `verifiedOn` is the audit date; `covers` identifies which facts the cited official page supports.

The two SI awards are upcoming, not open, as of this check. The official pages were directly read in the independent spot check below; they state that the scholarship period is 8–24 February 2027 and closes at 14:59 CET on 24 February. Bangladesh is eligible for Global Professionals with the specific 3,000-hour work-experience condition; Pioneering Women in STEM adds its applicant and eligible-STEM-programme conditions. The existing source register already marks SI as `restricted` because robots returned 403; the manual review does not authorize automated fetching.

KTH and Uppsala have dated 2027 scholarship windows; Lund's exact 2027 dates are unpublished, so the prior 16 February 2026 closing date is mentioned only as an explicitly historic note, not populated as the current `closes`. LiU only announces an early-April 2027 scholarship window, not exact dates. Helsinki and Tampere dates below are the official 2027 master's application windows associated with their admission scholarships. An earlier attempt to read Aalto's main scholarship page returned HTTP 406; the independent re-check below directly read the current scholarship and application pages and confirmed the terms and 2027 deadlines. Do not ingest a detail that remains null or marked missing as a confirmed requirement.

Chalmers is not in this candidate batch: its official page says details for the 2027 scholarship round will be published later, without a specific confirmed scholarship identity or terms. Oulu, LUT and Turku were not checked for current-cycle award terms in this pass.

## Existing seed: missing-field counts

Counts are over all 20 items. A value counts as missing if it is `null`, an empty string, array or object. This measures absent values, not whether a field is inapplicable; empty `documents` therefore means no document list was recorded, not that no documents are required.

| Field | Missing |
|---|---:|
| `bangladeshEligibility` | 1 |
| `eligibility` | 0 |
| `english` | 8 |
| `documents` | 9 |
| `applicationFee` | 19 |
| `applicationProcedure` | 14 |
| `applicationUrl` | 17 |
| `cycle` | 2 |
| `fundingType` | 1 |
| `tuitionCoveragePct` | 7 |
| `benefits` | 0 |
| `officialUrl` | 0 |
| `sources` | 0 |
| `missing` (known caveats) | 0 |
| `verifiedOn` | 0 |

Within the 18 non-null cycle objects, `opens` is missing for 9 and `closes` for 7. Across all 20 records, 11 lack an opening date, 9 lack a closing date, and 13 lack an `academicYear`. Fourteen cycle notes do not state a timezone or UTC offset. That last count is a completeness signal, not proof that the original page omitted its timezone: several seed entries may have dates only or may use unrecognized timezone wording.

All 20 records have at least one source and a record-level verification date, but none has structured per-field verification timestamps or machine-readable field-to-source relationships. The free-text `covers` descriptions are useful attribution but cannot show which source supports each individual eligibility, funding, or date assertion with its own checked date.

## Official re-check of existing records

Seven existing records were compared with current official pages; six or more facts are independently re-checked as requested.

| Existing record | Official evidence and result |
|---|---|
| Chevening Bangladesh (`chevening-bangladesh`) | [Country page](https://www.chevening.org/scholarship/bangladesh/) states that applications for 2027–28 are closed. The seed's `confirmedClosed: true` is correct. The live page no longer gives an exact closing date; do not infer one from the general timeline. |
| Commonwealth Master's (`commonwealth-masters`) | [CSC call](https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarships/) states closed for 2027/28 and a 16:00 BST closing time on 20 October. This matches the seed cycle date and status. |
| Stipendium Hungaricum (`stipendium-hungaricum`) | [Official application page](https://stipendiumhungaricum.hu/apply/) still links the 2026/27 call and lists 15 January 2026 as the application deadline. The seed correctly labels that cycle closed and says no 2027/28 call was verified; do not present 15 January 2026 as a current deadline. |
| MAECI Italy (`maeci-italian-government-grants`) | [Italian Embassy in Dhaka](https://ambdhaka.esteri.it/en/news/dall_ambasciata/2026/03/italian-government-study-grants-for-foreign-and-italian-students-residing-abroad-a-y-2026-2027/) confirms €1,200/month and the 26 March 2026 portal deadline. The seed's award amount and closed date match; its cycle remains historical. |
| France Excellence Eiffel (`france-excellence-eiffel`) | [Campus France 2027 call](https://www.campusfrance.org/en/france-excellence-eiffel-scholarship-program) confirms a 6 January 2027 inclusive institutional submission deadline and that only French institutions submit nominations. It says the campaign opened in **October 2026**, not on 2 October. The earlier seed's exact date was unsupported; the Phase A seed now sets `cycle.opens` to null and retains the confirmed close. |
| ETH ESOP (`eth-zurich-esop`) | [ETH official page](https://ethz.ch/students/en/studies/financial/scholarships/excellencescholarship.html/) confirms the 1–30 November 2026 window, 11:59 MEZ deadline, first master-application window, top-10% academic criterion and CHF 13,500/semester from autumn 2027. Seed award facts and date are correct, but its note saying to confirm the deadline time is stale/incomplete: the exact time zone is now published. |
| Gates Cambridge (`gates-cambridge-international`) | [University of Cambridge award page](https://www.student-funding.cam.ac.uk/fund/gates-cambridge-scholarship-2026) lists 2027/28, full-cost support including the University Composition Fee and maintenance, and a deadline matching the course funding deadline. The seed's cycle framing and funding summary are consistent; applicants still need their course-specific deadline. |

### Confirmed issue

| Severity | Finding and current status | Evidence |
|---|---|---|
| Low | The audited seed gave `france-excellence-eiffel.cycle.opens` as 2 October 2026, but Campus France only says October 2026. **Resolved in the Phase A seed:** `opens` is null and the confirmed `closes: 2027-01-06` is retained. | Official 2027 call above, checked 2026-11-26. |

No critical or high-severity issue was confirmed in this bounded data re-check. This is not a full security or application audit.

## Ranking-value display

- **QS:** its official [data copyright page](https://www.topuniversities.com/data-copyright) states its rankings data is under **CC BY-NC-ND 4.0**. That is not unrestricted permission: attribution, non-commercial use and no derivatives apply. Confirm that GradMeridian's use is non-commercial and does not adapt the data before displaying stored numeric ranks; otherwise obtain written permission or link to the official profile without copying the number.
- **THE and ARWU/ShanghaiRanking:** no licence authorizing this product's redistribution of their numeric ranking datasets was verified in this check. Do not scrape or bulk-copy values. Use official profile links unless a current licence or written permission explicitly allows the proposed display.
- **ROR and OpenAlex:** their institution/research metadata are not university-ranking values and must not be presented as rankings or converted into an implied global rank.

This is a conservative data-use recommendation, not legal advice. Store provider, edition/year, ranking category, rank/range, official profile URL and verification date only after confirming the applicable licence for the intended use.

## Proposed source-catalog entries

The following are source-register additions to consider; `data/sources/sources.json` was not changed. Fields and values follow that file's source-entry shape. Robots and automated-use terms were not separately verified for these origins, so leave them manual/unknown until checked. SI is already registered there as restricted.

```json
[
  {"id":"kth","name":"KTH Royal Institute of Technology","owner":"KTH Royal Institute of Technology","countryCode":"SE","type":"university","baseUrl":"https://www.kth.se/","trust":"official_institution","accessRestrictions":"Checked 2026-11-26. Robots policy and automated-use terms not checked; use cited public pages for manual verification only.","crawlPermission":"unknown","refreshDays":30,"extraction":"manual"},
  {"id":"uppsala-university","name":"Uppsala University","owner":"Uppsala University","countryCode":"SE","type":"university","baseUrl":"https://www.uu.se/","trust":"official_institution","accessRestrictions":"Checked 2026-11-26. Robots policy and automated-use terms not checked; use cited public pages for manual verification only.","crawlPermission":"unknown","refreshDays":30,"extraction":"manual"},
  {"id":"lund-university","name":"Lund University","owner":"Lund University","countryCode":"SE","type":"university","baseUrl":"https://www.lunduniversity.lu.se/","trust":"official_institution","accessRestrictions":"Checked 2026-11-26. Robots policy and automated-use terms not checked; use cited public pages for manual verification only.","crawlPermission":"unknown","refreshDays":30,"extraction":"manual"},
  {"id":"linkoping-university","name":"Linköping University","owner":"Linköping University","countryCode":"SE","type":"university","baseUrl":"https://liu.se/","trust":"official_institution","accessRestrictions":"Checked 2026-11-26. Robots policy and automated-use terms not checked; use cited public pages for manual verification only.","crawlPermission":"unknown","refreshDays":30,"extraction":"manual"},
  {"id":"aalto-university","name":"Aalto University","owner":"Aalto University","countryCode":"FI","type":"university","baseUrl":"https://www.aalto.fi/","trust":"official_institution","accessRestrictions":"Checked 2026-11-26. Robots policy and automated-use terms not checked; an alternate scholarship URL returned HTTP 406, but cited canonical scholarship and application pages were read directly; use cited pages for manual verification only.","crawlPermission":"unknown","refreshDays":30,"extraction":"manual"},
  {"id":"university-helsinki","name":"University of Helsinki","owner":"University of Helsinki","countryCode":"FI","type":"university","baseUrl":"https://www.helsinki.fi/","trust":"official_institution","accessRestrictions":"Checked 2026-11-26. Robots policy and automated-use terms not checked; use cited public pages for manual verification only.","crawlPermission":"unknown","refreshDays":30,"extraction":"manual"},
  {"id":"tampere-university","name":"Tampere University","owner":"Tampere University","countryCode":"FI","type":"university","baseUrl":"https://www.tuni.fi/","trust":"official_institution","accessRestrictions":"Checked 2026-11-26. Robots policy and automated-use terms not checked; tuition page returned HTTP 406; use cited public pages for manual verification only.","crawlPermission":"unknown","refreshDays":30,"extraction":"manual"}
]
```

## Recommended follow-up

1. Correct the Eiffel opening date and refresh the ETH ESOP deadline note in the seed before the next data release.
2. Keep unknown fields null; add per-field evidence and verification dates rather than filling blanks with typical or previous-cycle requirements.
3. Give each cycle an explicit year/intake and status, and preserve exact deadline time plus timezone/UTC offset where the official source provides them. Keep prior-cycle dates explicitly archived.
4. Re-check the current Aalto scholarship terms and direct scholarship portal instructions manually before treating that candidate's unspecified amount/procedure as confirmed.
5. Add Nordic domains to the source catalog only after checking each robots policy and terms; continue manual use where permission is unknown or restricted.

## Independent official-page spot check

On 2026-11-26, the reviewer directly read the current official pages for both Swedish Institute awards, KTH, Uppsala, Lund, Linköping, Aalto and the University of Helsinki. The SI pages confirm Bangladesh eligibility, the 8–24 February 2027 window and a 14:59 CET close on 24 February; the Global Professionals page states full tuition, a monthly living allowance and a travel grant, while Pioneering Women in STEM is limited to women from its listed countries and eligible STEM programmes. KTH confirms full tuition but no living costs, and its 15 January 2027 close and first-priority condition. Uppsala confirms a full-tuition-only award, a 16 January–1 February 2027 period and its first-priority condition. Lund confirms tuition-only grants with variable coverage and no published 2027 opening or closing date. Linköping confirms the usual 50% reduction, its 2027 early-April application window and minimum academic threshold. Aalto confirms a full tuition waiver, no living-cost support, the application-period procedure and a 5 January 2027 23:59 UTC+2 master’s deadline. Helsinki confirms tuition-fee liability rules and 50% or 100% tuition waivers, with living costs excluded.

The official Tampere tuition and application pages returned HTTP 406 to the reviewer; search-indexed text was not treated as sufficient verification. Tampere remains in the seed with status `needs_review` and an explicit verification gap. Eight Nordic records were checked against directly readable official pages and one remains pending direct confirmation; the seed still has 29 total records, including all 20 original slugs. The inaccessible Tampere pages must be re-checked before upgrading that record to `officially_sourced`.
