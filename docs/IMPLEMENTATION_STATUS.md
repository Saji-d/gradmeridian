# Implementation status

**Phase 1 foundation.** The application is local and seed-backed. The repository contains curated catalog and IELTS resource data, a migration-managed PostgreSQL foundation, offline worker validation and a manual CI workflow. The SQL tables and RLS are executable and the app reads its curated JSON independently.

| Area | Current boundary |
| --- | --- |
| Study Abroad | Local scholarship search, destination and funding filters, detail and source pages, and curated country, university and programme references |
| IELTS | Academic test format and skill pages, with reviewed resource and external mock references |
| Database | Isolated migration and policy checks. Runtime database access and seed import are pending |
| Workers | Offline validation and dry-run CLI. Internal HTTPS fetch helper tested offline with fixtures. Network ingestion is pending |
| Personalization | Eligibility design. Auth integration, matching and private workflows pending |
| Operations | $0 local setup. Scheduled ingestion, notifications and deployment pending |

See the [roadmap](ROADMAP.md) for phase boundaries and [testing](TESTING.md) for reproducible checks. See the [Phase 1 review](PHASE1_REVIEW.md) for recorded results and remaining boundaries.
