# GradMeridian development instructions

GradMeridian helps students discover international graduate funding and prepare for IELTS. Use the production release status and review documents to check current scope. Keep infrastructure at $0. Accounts, deployment, paid dependencies, secrets, commits and pushes require explicit owner authorization.

## Architecture and organization

Use the Next.js App Router and TypeScript for the app. Keep reusable UI in `src/components/`, shared utilities in `src/lib/` and feature logic together as it grows. Use `data/` for reviewed JSON, `supabase/migrations/` for versioned Postgres policies and schema, `workers/` for Python validation, and `docs/` for product and architecture decisions. Read [architecture](docs/SYSTEM_ARCHITECTURE.md) and [implementation status](docs/IMPLEMENTATION_STATUS.md).

## Owner requirements

These hold in every session. Details and phase order are in the [improvement roadmap](docs/IMPROVEMENT_ROADMAP.md).

- The site is the owner's personal platform: exactly one account, public sign-up disabled, no multi-user or SaaS infrastructure. Two or three friends browse without accounts and may run a temporary eligibility check.
- The owner's profile, preferences, bookmarks, applications, checklists, study plans and progress should live in Supabase and load on any device. Signing out clears the session and private data on that device, never the saved records. Preserve existing browser data when migrating. See [decision 0006](docs/decisions/0006-owner-saved-work.md).
- The owner is from Bangladesh and will study with a spouse. Spouse visa and work rights are a major decision factor. Keep academic eligibility, funding suitability and immigration eligibility as separate assessments. A fully funded award does not imply spouse funding.
- Visa statistics need official sources with period, visa category, nationality and sample size. Never mix tourist with student figures or present a rate as a personal probability.
- Show original currencies with estimated BDT, the rate date and assumptions. Proof of funds is not an expense. Unknown cost is never zero or free.
- Never fabricate requirements, double-count overlapping employment, quote outdated research accuracy or call unpublished work published. Flag conflicts between profile sources for the owner.
- Permanent $0 additional infrastructure cost.

## Safety and data quality

Keep private profile inputs, academic records and credentials out of the repository. Never read `.private/profile.md` or `portfolio-raw.txt` as part of this work. Every database table needs RLS with least-privilege grants. Keep visitor profiles and matching in the browser. Only the single database-designated owner has server-side data: the profile ([decision 0005](docs/decisions/0005-owner-sign-in.md)) and saved work ([decision 0006](docs/decisions/0006-owner-saved-work.md)): add no sign-up or other account flow, use no service key in the app, and never log or cache private values. Preserve RLS on existing migrations. See [security and privacy](docs/SECURITY_AND_PRIVACY.md).

Trace public claims to reviewed sources. Preserve unknown and conflicting fields, verification dates and annual cycles. Avoid mock aggregate counts or matching outputs presented as real. Show future features as pending and make available controls work. Workers honor reviewed permissions and robots rules. Phase 1 worker commands validate and dry-run offline. See [data sources](docs/DATA_SOURCES.md) and [worker design](docs/WORKER_ARCHITECTURE.md).

## Dates

Show "today", countdowns and reminders in Asia/Dhaka. Record `closesTime` and `timeZone` on a cycle only when the provider publishes them, and never display a time for a date-only deadline.

## Verification

Keep changes small and readable. Run `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, and `pnpm build` as applicable. Run `python3 -m workers`, offline unit tests and the Docker migration check when changing data, workers or SQL. See [testing](docs/TESTING.md) and [roadmap](docs/ROADMAP.md).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
