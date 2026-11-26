# GradMeridian

**Your world of academic opportunities.**

GradMeridian is a local-first catalogue for graduate study discovery and IELTS preparation. Funding requirements, deadlines and test resources are scattered across providers and institutions. The project brings reviewed references into one place, preserves the scope of each fact and makes missing information visible.

## What it covers

- **Study Abroad** covers scholarships, their documented application cycles, and country, university and programme references. Search the scholarship catalogue with shareable filters and sorting, cross-check official sources and compare awards saved in your browser.
- **IELTS Academy** includes reviewed test guides, original drills, a writing workspace, browser-local recording, study plans and progress, and external mock references.
- **Application workspace** tracks application status, notes, tasks, document preparation, deadlines and reminders in the browser. It includes JSON backups, CSV and calendar downloads.

GradMeridian runs from curated JSON without accounts or environment variables. With a database configured, the site owner alone can sign in to keep a private profile; there is no visitor sign-up. Profile, destination preferences and My Matches work in the browser. Import or download versioned profile JSON to move your data between browsers. Explore 25 universities and 39 master’s programmes by destination and discipline, check official ranking profiles, or compare and bookmark records. A configured Supabase instance can serve the same academic and scholarship catalogues. See the [database setup and import](docs/DEPLOYMENT.md). See [implementation status](docs/IMPLEMENTATION_STATUS.md) and [screenshots](docs/screenshots/).

## Local development

Use the Node and pnpm versions in `package.json`. The default app requires no environment configuration. See [.env.example](.env.example).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Next.js. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm test:e2e` for application verification. Use `python3 -m workers --source erasmus-plus` for an offline registry and seed check, and `./scripts/check-migrations.sh` to apply the schema and test RLS in disposable Postgres. See [testing](docs/TESTING.md).

## Architecture and repository

Next.js App Router, React and TypeScript share one shell across the two product modules. Tailwind, local UI primitives and Lucide provide interface styling. PostgreSQL retains scholarship cycles and private source evidence. A transactional import publishes the validated catalogue, with PostgreSQL full-text search in database mode and equivalent prefix matching over the local seed. Python validates checked-in data. Manual GitHub Actions workers run without application secrets.

| Path | Purpose |
| --- | --- |
| `src/app/`, `src/components/`, `src/lib/` | Routes, shared UI and app utilities |
| `data/` | Reviewed [seeds and source registry](data/README.md) |
| `supabase/migrations/` | Versioned [database schema](docs/DATABASE_SCHEMA.md) |
| `workers/`, `scripts/`, `tests/` | [Worker checks](docs/WORKER_ARCHITECTURE.md), local verification and app tests |
| `docs/` | Product, architecture, research and decisions |

Explore the [system architecture](docs/SYSTEM_ARCHITECTURE.md) or open [architecture.html](docs/architecture.html) directly in a local browser.

## Hosting, cost and privacy

The local app uses $0 infrastructure. The [deployment design](docs/DEPLOYMENT.md) provides an optional hosted path using Vercel Hobby, Supabase Free and bounded GitHub Actions usage, subject to the [free-tier budget](docs/FREE_TIER_BUDGET.md). The [live app](https://gradmeridian.vercel.app) serves reviewed public data. Visitors’ profiles, matching, shortlists, application records, IELTS drafts and recordings stay in their browser. The owner’s profile is stored privately under row level security ([setup](docs/DEPLOYMENT.md#owner-sign-in)). Each workspace offers local backup and clear controls. See [security and privacy](docs/SECURITY_AND_PRIVACY.md), [security reporting](SECURITY.md), [contributing](CONTRIBUTING.md) and [license](LICENSE).
