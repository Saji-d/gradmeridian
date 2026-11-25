# Implementation status

**Phase 9 production release.** The repository bundles 20 reviewed scholarship records. A configured Supabase Data API serves its independently published catalogue, with reviewed JSON available as fallback. Both modes share validation, term normalization, filters and display. Database searches use a PostgreSQL full-text index. Hosted setup is an operator step.

| Area | Current boundary |
| --- | --- |
| Explorer | Full-text prefix matching across award content, shareable filters and sorting, eight results per page, and empty states |
| Scholarship details | Recorded cycle scope and dates, documented funding, requirements, procedures, official sources and latest review |
| Countries | Reviewed country profiles with education and immigration links, scholarship results and available institution and programme profiles. Other destinations link to filtered awards |
| Academic explorer | 25 universities, 39 master’s programmes, 24 discipline categories, provider profile links and explicit institution-level scholarship links |
| Bookmarks and compare | Save awards, universities and programmes in this browser. Compare two or three records of the same type |
| PostgreSQL | Versioned schema, retained cycles and private evidence. An operator-only transactional RPC imports the scholarship seed. The app reads through the public role |
| IELTS | Academic study routines, reviewed resources, original practice, local writing and recording, study plans and practice history |
| Workers | Offline validation and bounded review sync with one cleared scholarship URL. Programme and IELTS links await exact permission. Worker reports include dated quota state and stay local or in private Actions artifacts |
| Applications | Browser-local application statuses, notes, status history, tasks, reusable document checklist, reminders, JSON backup and CSV and calendar exports |
| Personalization | Public Profile, Settings and My Matches. Browser storage with versioned JSON import and export and confirmed clearing. Cross-device sync is outside the design |

Search supports the structured facts in the reviewed seeds. Coverage percentages compare tuition only. Deadline status and sorting use recorded calendar dates, with scope and certainty explained alongside each date. Additional filters for comparable grades, English thresholds and waivers, research, fees across all programmes, programme-level award eligibility and personal alignment depend on more comparable source data. Country cost comparisons and post-study work guidance need separately sourced data. Previous cycles are retained in PostgreSQL. The public detail shows the currently published cycle and its latest recorded review.

See [production verification](PHASE9_REVIEW.md), [Phase 8 verification](PHASE8_REVIEW.md), [Phase 7 verification](PHASE7_REVIEW.md), [Phase 6 verification](PHASE6_REVIEW.md), [Phase 5 verification](PHASE5_REVIEW.md), [Phase 4 verification](PHASE4_REVIEW.md), [Phase 3 verification](PHASE3_REVIEW.md), [Phase 2 verification](PHASE2_REVIEW.md), the [roadmap](ROADMAP.md) and [testing](TESTING.md).
