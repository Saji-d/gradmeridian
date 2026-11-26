# Implementation status

**Phase 9 production release, followed by Improvement Phase A fixes and owner sign-in (deployed 2026-11-26).** The repository bundles 29 scholarship records, including nine Nordic records; eight were checked against directly readable official pages and one is marked `needs_review` because the official pages returned HTTP 406. A configured Supabase Data API serves its independently published catalogue, with reviewed JSON available as fallback. Both modes share validation, term normalization, filters and display. Search, lists and detail pages read one cached copy of the catalogue. Every catalogue page says when the bundled snapshot is shown. Hosted setup is an operator step.

**Phase B, first slice (deployed 2026-11-26).** New colour and type system; scholarship rows with status, Dhaka deadline and key facts; twelve-month deadline strip, quick filters and removable chips; closed cycles listed last; Ctrl K jump list; breadcrumbs and a persistent application summary on details. Personal eligibility is not shown on listing rows. BDT conversion does not exist.

**C1 spouse and visa evidence (deployed 2026-11-26).** Eighteen destinations have structured, source-linked spouse visa, joint-application timing and work-right answers, plus available official proof-of-funds, fee, processing, insurance, accommodation, scholarship-allowance and approval-statistics information. AU, SE, DE, FI, GB, CA, FR, HU and IE were independently rechecked against official sources; future restrictions are distinguished from current law and displayed on country cards. Immigration answers are kept separate from academic eligibility and scholarship funding; unconfirmed answers are not treated as yes. A second check covered the visa, together and work answers for 15 destinations; AE, SA and TR were not rechecked. Amounts and statistics were mostly read once. No two-person living-cost estimate or BDT calculation is available.

**Phase B, remaining slices (deployed 2026-11-26).** The overview shows the next scholarship deadlines in Dhaka time and, read from browser storage after the page loads, application deadlines, status counts, documents to prepare, bookmarks and the next IELTS study day. University and programme rows carry their key facts, result counts, removable filter chips and a clearer compare; ranking profiles are named by provider and edition, with no positions. IELTS resources and mock tests have search and filters by skill, type and recorded access cost. My Matches, programmes, universities, resources, mock tests, session history and Profile start short, with one button or section to show the rest. Removing a recording, practice session or application task can be undone until the page is left. Storage keys, record shapes, schema and sign-in are unchanged. At 390 px, IELTS overview, skill pages and the countries list are still long. The owner sign-in browser tests were updated for the collapsed profile sections but not rerun, because they need the local database stack.

**Account sync (deployed 2026-11-26).** The signed-in owner's applications, documents, reminders, bookmarks and IELTS progress are saved to `public.owner_record` and load on any device ([decision 0006](decisions/0006-owner-saved-work.md)); migration `20261128000000_owner_records.sql` is applied. The table below describes visitors; where it says "browser-local", the signed-in owner's data is in the account.

| Area | Current boundary |
| --- | --- |
| Explorer | Accent-insensitive prefix matching across award content, shareable filters and sorting, eight results per page, and empty states |
| Scholarship details | Recorded cycle scope and dates, documented funding, requirements, procedures, official sources and latest review |
| Countries | Reviewed country profiles with education and immigration links, scholarship results and available institution and programme profiles. Other destinations link to filtered awards |
| Academic explorer | 25 universities, 39 master’s programmes, 24 discipline categories, provider profile links and explicit institution-level scholarship links |
| Bookmarks and compare | Save awards, universities and programmes in this browser. Compare two or three records of the same type |
| PostgreSQL | Versioned schema, retained cycles and private evidence. An operator-only transactional RPC imports the scholarship seed. The app reads through the public role |
| IELTS | Academic study routines, reviewed resources, original practice, local writing and recording, study plans and practice history |
| Workers | Offline validation and bounded review sync with one cleared scholarship URL, so nearly all tracked links are checked by hand. Programme and IELTS links await exact permission. Worker reports include dated quota state and stay local or in private Actions artifacts |
| Applications | Browser-local application statuses, notes, status history, tasks, reusable document checklist, reminders, JSON backup and CSV and calendar exports |
| Personalization | Public Profile, Settings and My Matches, with editable Bangladesh form defaults and default excluded destinations. Nothing is stored until the visitor saves, and matching stays empty without a profile. Browser storage with versioned JSON import and export and confirmed clearing. Cross-device sync is outside the design |

Search supports the structured facts in the reviewed seeds. Coverage percentages compare tuition only. Dates, countdowns, reminders and "today" use Asia/Dhaka. A deadline with a published time and zone is shown in Dhaka time beside the provider's own. A date-only deadline is never given a time: from its date it reads "check the time", and it counts as closed once that date has ended everywhere. My Matches lists open possibilities before ineligible and closed awards and hides alignment for the latter. Structured eligibility rules exist for two awards only. Additional filters for comparable grades, English thresholds and waivers, research, fees across all programmes, programme-level award eligibility and personal alignment depend on more comparable source data. Country cost comparisons and post-study work guidance need separately sourced data. Previous cycles are retained in PostgreSQL. The public detail shows the currently published cycle and its latest recorded review.

See [production verification](PHASE9_REVIEW.md), [Phase 8 verification](PHASE8_REVIEW.md), [Phase 7 verification](PHASE7_REVIEW.md), [Phase 6 verification](PHASE6_REVIEW.md), [Phase 5 verification](PHASE5_REVIEW.md), [Phase 4 verification](PHASE4_REVIEW.md), [Phase 3 verification](PHASE3_REVIEW.md), [Phase 2 verification](PHASE2_REVIEW.md), the [roadmap](ROADMAP.md) and [testing](TESTING.md).

## Owner sign-in

One owner account with a private profile and preferences ([decision 0005](decisions/0005-owner-sign-in.md)). Visitors need no account. Saved work is covered by account sync above. Verified on the hosted project on 2026-11-26: the six migrations are applied, one owner is designated, new sign-ups are off, the 29-record catalogue is published and anonymous responses carry no profile values. The recorded time zone and comparison currency do not yet change dates or amounts.

## Deferred from the audits

| Item | Reason |
| --- | --- |
| Structured rules for more awards; use of IELTS, CGPA and budget | Needs per-award source review. The page states the current limit |
| More automated worker sources | Each needs reviewed robots and terms permission |
| Rolling and archived cycle states | No current record needs them; tentative is supported |
| Slim catalogue reads, per-record queries, hash-based CSP for static pages | Larger data-layer changes |
| Unsaved-edit warning for browser Back | Link, reload and tab close are covered |
| GitHub repository settings (Dependabot alerts, branch rules) | Account settings, owner only |
| Security document wording on worker egress controls | Outside this change |
| Design proposals (live audit P1 to P16) | Later improvement phase |
