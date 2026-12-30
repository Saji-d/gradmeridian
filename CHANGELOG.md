# Changelog

## 0.2.0 (Unreleased)

### Completed work since v0.1.0

- Completed the Phase 2–9 product slices: scholarship and academic discovery, reviewed destination guidance, browser-local profile and matching, IELTS practice, application workspaces, bounded review automation and owner-only production sync.
- Expanded the bundled catalogues to 163 scholarships, 75 universities and 150 master's programmes, with 16 country records, 46 IELTS resources and 18 mock tests.
- Added original IELTS audio and practice, family planning and preparation guides, evidence-backed funding and ranking profiles, and private owner account sync while keeping visitor records in browser storage.
- Added owner-only sign-in and a private server profile; visitors still need no account.
- Refined the Study Abroad and IELTS entry points and corrected source links.

- Added a Monday/Wednesday/Friday discovery trial on the canonical repository’s default branch, with human review before publication.

### Earlier completed slices

- Turned the overview into next deadlines and saved progress, added key facts and filter chips to universities and programmes, search and filters to IELTS resources and mock tests, much shorter long pages, and undo for removed tasks, sessions and recordings.

- Added sign-in for the site owner only, with a private server-side profile, password change and approved import of a browser profile. Profile version 2 adds time zone, comparison currency and preferred specialisation.
- Show dates, countdowns and reminders in Asia/Dhaka, keeping each provider's date, time and zone, with no invented times.
- List open possibilities before ineligible and closed awards in My Matches, and keep overdue tasks in Reminders.
- Added editable Bangladesh defaults, field-level profile errors and warnings for unsaved edits.
- Added nine Swedish and Finnish awards for 2027, corrected the Eiffel opening date and replaced broken source links.
- Fixed academic search, stale filters, mobile menu layout, silent snapshot fallback and the review queue limit.
- Added a migration that archives unpublished awards, keeps record review dates and removes unused signed-in write grants.
- Added original IELTS exercises, writing drafts, consent-based local recording, study plans and practice history.
- Added browser application tracking, document preparation, shortlists, reminders, validated backups and CSV and calendar downloads.
- Expanded the bundled scholarship catalogue to 20 reviewed records and retained search during database outages.
- Added dated quota status and fewer checkpoint writes for the weekly review worker.
- Added keyboard, responsive, cross-browser and production smoke coverage.

- Expanded university and master’s programme discovery to 25 universities and 39 programmes, with country and discipline filters.
- Added browser bookmarks, side-by-side academic comparisons, institution-level scholarship links and reviewed ranking-provider profiles with reuse terms.
- Added a service-only academic catalogue import and a read-only Supabase snapshot with a checked-in fallback.

- Added the Phase 2 scholarship explorer with full-text search, evidence-backed filters, sorting, pagination and shareable URLs.
- Expanded the reviewed master's catalogue to 18 opportunities and added per-award review dates.
- Added a transactional scholarship seed import, optional Supabase reads and versions of annual cycles and source evidence in PostgreSQL.
- Added destination scholarship listings, richer application details, browser bookmarks and side-by-side comparison.
- Added migration and browser coverage for imports, permissions, filter navigation and saved awards.

## 0.1.0 foundation

- Established the Phase 1 local application and reviewed academic and IELTS data foundation.
- Added PostgreSQL catalog, cycle and provenance schema with RLS and a disposable verification harness.
- Added offline registry and seed checks, a dry-run fetch skeleton and a manually triggered worker workflow.
- Documented product boundaries, architecture, future eligibility evaluation and zero-cost operations.
