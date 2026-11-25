# ADR 0002 — Use curated JSON now and scoped Data API access later

**Status** Accepted for Phase 1.

Use reviewed JSON at build and local runtime. It supports a fresh checkout without accounts, credentials or quota use. The tradeoff is that updates require reviewed file changes and runtime data is static.

Maintain SQL migrations independently. When private features are introduced, prefer Supabase's user-scoped Data API so database policy sees the authenticated identity. Direct SQL and Drizzle were considered for typed querying and transactions. A server-side ORM connection would need explicit privilege and ownership controls, and adds no value to Phase 1's JSON reads. Keep operator migrations distinct from app credentials. See [schema](../DATABASE_SCHEMA.md).
