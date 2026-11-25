# Roadmap

| Phase | Scope |
| --- | --- |
| 1 | Local project and product foundation, reviewed seeds, database and worker skeletons, tooling and documentation |
| 2 | Scholarship explorer, detail, evidence and search |
| 3 | University, programme and country browsing and comparisons |
| 4 | Reviewed automated collection, verification, monitoring and publishing |
| 5 | Owner profile, deterministic eligibility and explainable alignment |
| 6 | IELTS practice, mock workflows and study progress |
| 7 | Saved opportunities, applications, tasks, checklists and reminders |
| 8 | Automation, quota optimization and quality assurance |
| 9 | Owner-approved production deployment on eligible free plans |

## Opportunity monitoring design

Later in-app notifications can surface relevant new opportunities, opening and deadline reminders, material changes to saved awards, outstanding documents, IELTS tasks and stale sources for administrators. Use per-owner reminder intervals, deduplicate by event and subject, and apply the same access rules as the underlying records. Calendar ICS export uses known dates and time zones. Background job timing is best effort. Email is optional and subject to the zero-cost requirement. Phase 1 contains the design only.
