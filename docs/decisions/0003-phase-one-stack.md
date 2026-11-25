# ADR 0003 — Keep Phase 1 local and lean

**Status** Accepted for Phase 1.

Use Next.js, React, TypeScript, Tailwind, local shadcn-style primitives, Lucide and pnpm for the application foundation. Use Vitest and Playwright tooling for application checks, Python's standard library for validation and bounded fetch planning, and migration-managed PostgreSQL for persistence design.

Defer Supabase SDK wiring, Drizzle, Storage, scraper libraries, browser-based extraction, fuzzy search and charting until a feature exercises them. Plain SQL keeps policies and grants directly reviewable. PostgreSQL full-text search covers the initial schema needs. A serverless deployment remains a design pending approval. The tradeoff is that deployment and integration tests need to happen in the phases that enable those paths.
