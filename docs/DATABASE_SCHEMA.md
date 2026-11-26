# Database schema

The [foundation migration](../supabase/migrations/20261125000000_foundation.sql) defines normalized catalog and owner-scoped tables. The [Phase 2 migration](../supabase/migrations/20261125010000_scholarship_catalog.sql) adds the scholarship publication table and a private record of reviewed evidence. Apply all migrations before importing the checked-in catalogues.

The service-role import is a single transaction and serializes concurrent calls. It upserts providers by name, scholarships by slug and cycles by scholarship plus label. Requirements, benefits and documents belong to their cycle. Source evidence retains the award, the optional cycle, the official URL, the review date and the exact coverage summary. An identical import preserves child rows and leaves one copy of each reviewed evidence row. A newer cycle can replace the public snapshot. Earlier cycles and removed snapshot entries can still be read through the public normalized tables. The private evidence log retains earlier reviews and is accessible to database operators.

The public publication table has SELECT-only RLS for anonymous and authenticated roles. A security-invoker read returns a consistent snapshot for the app. The import is a fixed-search-path function and execution is granted only to the service role. The private evidence table is outside the exposed Data API schemas and retains RLS. A GIN index supports PostgreSQL full-text prefix search over normalized award terms. The app uses the same tokenizer for its JSON fallback. Unfiltered public snapshots are cached for five minutes.

```mermaid
erDiagram
    COUNTRIES ||--o{ UNIVERSITIES : covers
    UNIVERSITIES ||--o{ UNIVERSITY_RANKINGS : ranks
    UNIVERSITIES ||--o{ PROGRAMS : offers
    SCHOLARSHIP_PROVIDERS ||--o{ SCHOLARSHIPS : funds
    SCHOLARSHIPS ||--o{ SCHOLARSHIP_CYCLES : has
    SCHOLARSHIP_CYCLES ||--o{ SCHOLARSHIP_PROGRAMS : links
    PROGRAMS ||--o{ SCHOLARSHIP_PROGRAMS : participates
    SCHOLARSHIP_CYCLES ||--o{ SCHOLARSHIP_REQUIREMENTS : constrains
    SCHOLARSHIP_CYCLES ||--o{ SCHOLARSHIP_BENEFITS : funds
    SCHOLARSHIP_CYCLES ||--o{ SCHOLARSHIP_DOCUMENTS : needs
    SOURCES ||--o{ SOURCE_RECORDS : identifies
    SOURCE_RECORDS ||--o{ FIELD_EVIDENCE : supports
    SCHOLARSHIPS ||--o{ FIELD_EVIDENCE : has
    SCHOLARSHIP_CYCLES o|--o{ FIELD_EVIDENCE : scopes
    SCHOLARSHIP_CYCLES ||--o{ VERIFICATION_EVENTS : reviewed
    SOURCE_RECORDS o|--o{ VERIFICATION_EVENTS : substantiates
    SCHOLARSHIP_CYCLES ||--o{ CHANGE_HISTORY : changes
    AUTH_USERS ||--o| PROFILES : owns
    AUTH_USERS ||--o{ BOOKMARKS : saves
    SCHOLARSHIPS ||--o{ BOOKMARKS : saved
    IELTS_RESOURCES {
        text id PK
        text url
    }
    IELTS_MOCK_TESTS {
        text id PK
        text url
    }
```

- Stable scholarship slugs and provider IDs separate identity from annual calls. A unique scholarship and cycle label preserves previous calls. Multiple programme-specific deadlines belong to their applicable scope. Unknown dates stay null and only a verified time with known time zone belongs in the deadline fields.
- The country browse catalog is selective. Scholarship destination codes can refer to a country outside that catalog or to a regional award. A scholarship may have no identified cycle.
- Requirements preserve source wording with nullable mandatory status. Benefits distinguish amount, currency and estimate. Application details can carry structured notes while schema shapes are still being reviewed.
- Private provenance links snapshots and field evidence to the award and, when applicable, its cycle. A composite key prevents associating evidence with another award's cycle. Source hashes and short evidence summaries are sufficient for review. Verification attempts and changes retain their own timestamps.
- Anonymous and authenticated roles can read published catalog tables. Owner-only profiles and bookmarks use the authenticated UUID and indexed ownership keys. The `catalog_private` schema is operator-only. Every table enables RLS. No app role can publish catalog rows.
- GIN indexes scholarship name and summary for initial full-text search. Browse, deadline and foreign-key indexes support common lookups. Ranking identity preserves publisher, edition and category.
- Phase 4 adds reviewed ingestion and operational staging. Phase 5 stores visitor profiles and computes matches in the browser. The application does not use the legacy profile and bookmark tables. Application tasks, reminders, IELTS study and storage are future schema changes.

The owner profile migration adds `owner_private.owner` (one operator-designated Auth user id, no API access), `public.is_owner()` and `public.owner_profile` (one JSON record, owner-only row level security). See [decision 0005](decisions/0005-owner-sign-in.md).

See [testing](TESTING.md) for the isolated PostgreSQL check and [security design](SECURITY_AND_PRIVACY.md) for production controls.


The [Phase 3 migration](../supabase/migrations/20261125020000_academic_catalog.sql) publishes universities, ranking profiles and programmes together as one validated JSON snapshot. The service-only import replaces the singleton only when its payload changes. The public read RPC uses SELECT-only RLS. The current publication accepts link-only ranking records. The app and importer reject rank values, and the snapshot table also rejects rank values in ranking entries. The Phase 1 normalized academic tables remain schema foundations for later ingestion and relationships. The current publication uses the snapshot, so one read obtains both registries consistently. University scholarship links are validated against curated award slugs by the importer.

## Owner saved work

`public.owner_record (user_id, key, record, revision)` has one row per owner and key (`applications`, `bookmarks`, `ielts`). `record` is a JSON object of at most 4 MB. Row level security permits only the designated owner. A write matches the current `revision` and stores the next one.
