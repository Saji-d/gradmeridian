# GradMeridian

**Your world of academic opportunities.**

GradMeridian is a local-first foundation for graduate study discovery and IELTS preparation. Funding requirements, deadlines and test resources are scattered across providers and institutions. The project brings reviewed references into one place, preserves the scope of each fact and makes missing information visible.

## What it covers

- **Study Abroad** covers scholarships, their documented application cycles, and country, university and programme references. The local scholarship list supports text, destination and funding filters.
- **IELTS Academy** covers test format, skills, learning resources and external mock references with their published access requirements.
- **In development** are full explorers, automatic collection, runtime database integration, owner authentication, applications, eligibility matching and IELTS practice progress. The [roadmap](docs/ROADMAP.md) tracks these capabilities.

Phase 1 uses curated local JSON with no required account, database connection or service key. The PostgreSQL migration and Python worker checks run independently. See [implementation status](docs/IMPLEMENTATION_STATUS.md) and [screenshots](docs/screenshots/).

## Local development

Use the Node and pnpm versions in `package.json`. The Phase 1 app requires no environment configuration. See [.env.example](.env.example).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL printed by Next.js. Run `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` and `pnpm test:e2e` for application verification. Use `python3 -m workers --source erasmus-plus` for an offline registry and seed check, and `./scripts/check-migrations.sh` to apply the schema and test RLS in disposable Postgres. See [testing](docs/TESTING.md).

## Architecture and repository

Next.js App Router, React and TypeScript share one shell across the two product modules. Tailwind, local UI primitives and Lucide provide interface styling. The database foundation uses PostgreSQL full-text search, historical scholarship cycles and private evidence tracking. Python validates checked-in data. Manual GitHub Actions workers run without application secrets.

| Path | Purpose |
| --- | --- |
| `src/app/`, `src/components/`, `src/lib/` | Routes, shared UI and app utilities |
| `data/` | Reviewed [seeds and source registry](data/README.md) |
| `supabase/migrations/` | Versioned [database schema](docs/DATABASE_SCHEMA.md) |
| `workers/`, `scripts/`, `tests/` | [Worker checks](docs/WORKER_ARCHITECTURE.md), local verification and app tests |
| `docs/` | Product, architecture, research and decisions |

Explore the [system architecture](docs/SYSTEM_ARCHITECTURE.md) or open [architecture.html](docs/architecture.html) directly in a local browser.

## Hosting, cost and privacy

The local app uses $0 infrastructure. The [deployment design](docs/DEPLOYMENT.md) describes a later path using Vercel Hobby, Supabase Free and bounded GitHub Actions usage, subject to the [free-tier budget](docs/FREE_TIER_BUDGET.md). Owner-only private features will use provisioned authentication and database-enforced ownership. See [security and privacy](docs/SECURITY_AND_PRIVACY.md), [security reporting](SECURITY.md), [contributing](CONTRIBUTING.md) and [license](LICENSE).
