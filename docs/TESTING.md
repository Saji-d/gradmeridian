# Testing

With dependencies installed, use each development command from the repository root.

| Command | Coverage |
| --- | --- |
| `pnpm dev` | Local navigation and layout review |
| `pnpm lint` | Application lint |
| `pnpm typecheck` | TypeScript and generated route types |
| `pnpm test` | Application unit tests |
| `pnpm audit` | Dependency audit |
| `pnpm build` | Production build |
| `pnpm test:e2e` | Chromium smoke tests against the production build. Install Chromium first with `pnpm exec playwright install chromium` |
| `python3 -m workers --source erasmus-plus` | JSON structure, evidence references and offline fetch plan |
| `python3 -m unittest discover -s workers/tests -v` | Offline fixtures for registry, seed validation and fetch restrictions |
| `./scripts/check-migrations.sh` | Applies migrations in throwaway PostgreSQL 17 and checks RLS, privileges and retained cycles |

The migration script uses Docker with no published ports or container network. It stubs Supabase roles and the JWT owner lookup, uses synthetic fixtures, and removes its container and anonymous volume on exit. RLS assertions compare two authenticated users and an anonymous role. Repeat Auth and Data API integration checks against a local Supabase stack when those app paths are built.

Inspect wide and narrow application views after UI changes. Verify links, keyboard navigation, empty states and visible evidence labels on both modules. See [implementation status](IMPLEMENTATION_STATUS.md).
