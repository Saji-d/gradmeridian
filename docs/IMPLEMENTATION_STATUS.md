# Implementation status

**Phase 2 scholarship intelligence MVP.** GradMeridian serves 18 reviewed scholarship records from checked-in JSON or a configured Supabase Data API. Both modes share validation, term normalization, filters and display. Database searches use a PostgreSQL full-text index. Hosted setup is an operator step.

| Area | Current boundary |
| --- | --- |
| Explorer | Full-text prefix matching across award content, shareable filters and sorting, eight results per page, and empty states |
| Scholarship details | Recorded cycle scope and dates, documented funding, requirements, procedures, official sources and latest review |
| Countries | Reviewed country profiles with education and immigration links, scholarship results and available institution and programme profiles. Other destinations link to filtered awards |
| Bookmarks and compare | Save on this browser and compare two or three awards, including unknown values and cycle notes |
| PostgreSQL | Versioned schema, retained cycles and private evidence. An operator-only transactional RPC imports the scholarship seed. The app reads through the public role |
| IELTS | Academic test format and skill pages, reviewed resources and external mock references |
| Workers | Offline validation and dry-run CLI. Collection and publishing automation are pending |
| Personalization | Owner authentication, matching, cross-device bookmarks, applications and reminders are pending |

Search supports the structured facts in the reviewed seeds. Coverage percentages compare tuition only. Deadline status and sorting use recorded calendar dates, with scope and certainty explained alongside each date. Additional filters for comparable grades, English thresholds and waivers, research, fees across all programmes, institution-level award links and personal alignment depend on more comparable source data. Country cost comparisons and post-study work guidance need separately sourced data. Previous cycles are retained in PostgreSQL. The public detail shows the currently published cycle and its latest recorded review.

See [Phase 2 verification](PHASE2_REVIEW.md), the [roadmap](ROADMAP.md) and [testing](TESTING.md).
