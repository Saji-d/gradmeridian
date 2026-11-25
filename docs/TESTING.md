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
| `./scripts/check-migrations.sh` | Applies migrations in throwaway PostgreSQL 17 and checks RLS, privileges, repeat import and retained cycles |

The migration script uses Docker with no published ports or container network. It stubs Supabase roles and the JWT owner lookup, uses synthetic fixtures, and removes its container and anonymous volume on exit. RLS assertions compare two authenticated users and an anonymous role. For actual Data API testing, start the local stack as described in [deployment](DEPLOYMENT.md). On a fresh stack, run both SQL test files with `docker exec -i supabase_db_GradMeridian psql -X -v ON_ERROR_STOP=1 -U postgres` and redirect each file to standard input. Import twice and verify the published record count, anonymous read access and rejected anonymous import requests. Run `pnpm build` and `pnpm test:e2e` both with the app's database variables unset and with the local API URL and publishable key exported. Stop the stack when finished.

Inspect wide and narrow application views after UI changes. Verify links, keyboard navigation, empty states and visible evidence labels on both modules. See [implementation status](IMPLEMENTATION_STATUS.md).

## Phase 5

Run the production build and Playwright suite in an isolated copy containing no dotenv files. Test once with both database variables unset and again with the loopback Data API and publishable key configured. The profile suite covers desktop Chromium and a mobile Chromium viewport, checks neutral defaults, edits, matches, valid and invalid JSON imports, export and confirmed clearing. It also checks that browser storage failures are reported and that requests carry no profile values. The existing migration check covers Phase 1–4 RLS and catalogue operations. Stop the local database stack after testing.

## Cross-browser workspace checks

Install Firefox with `pnpm exec playwright install firefox` and run this focused suite against a production build in the isolated copy.

```bash
pnpm test:e2e --browser firefox tests/accessibility.spec.ts tests/academic.spec.ts tests/applications.spec.ts tests/ielts.spec.ts
```

The focused suite covers keyboard focus, theme contrast tokens, 320- and 390-pixel widths, discovery, local backups and exports, and IELTS study progress. The full Chromium suite additionally exercises recording with a simulated microphone.
