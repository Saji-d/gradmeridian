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
| `pnpm test:e2e` | Browser smoke tests against the production build (uses installed Google Chrome locally; CI installs Playwright Chromium) |
| `python3 -m workers --source erasmus-plus` | JSON structure, evidence references and offline fetch plan |
| `python3 -m unittest discover -s workers/tests -v` | Offline fixtures for registry, seed validation and fetch restrictions |
| `./scripts/check-migrations.sh` | Applies migrations in throwaway PostgreSQL 17 and checks RLS, privileges, repeat import and retained cycles |

The migration script uses Docker with no published ports or container network. It stubs Supabase roles and the JWT owner lookup, uses synthetic fixtures, and removes its container and anonymous volume on exit. RLS assertions compare two authenticated users and an anonymous role. For actual Data API testing, start the local stack as described in [deployment](DEPLOYMENT.md). On a fresh stack, run both SQL test files with `docker exec -i supabase_db_GradMeridian psql -X -v ON_ERROR_STOP=1 -U postgres` and redirect each file to standard input. Import twice and verify the published record count, anonymous read access and rejected anonymous import requests. Run `pnpm build` and `pnpm test:e2e` both with the app's database variables unset and with the local API URL and publishable key exported. Stop the stack when finished.

Inspect wide and narrow application views after UI changes. Verify links, keyboard navigation, empty states and visible evidence labels on both modules. See [implementation status](IMPLEMENTATION_STATUS.md).

## Phase 5

Run the production build and Playwright suite in an isolated copy containing no dotenv files. Test once with both database variables unset and again with the loopback Data API and publishable key configured. The profile suite covers desktop Chromium and a mobile Chromium viewport, checks neutral defaults, edits, matches, valid and invalid JSON imports, export and confirmed clearing. It also checks that browser storage failures are reported and that requests carry no profile values. The existing migration check covers Phase 1–4 RLS and catalogue operations. Stop the local database stack after testing.

## Owner sign-in

`./scripts/check-migrations.sh` checks the owner policies for the owner, another account and anonymous callers. The browser suite `tests/owner.spec.ts` needs the local stack from [deployment](DEPLOYMENT.md). It creates two fictional users, designates one, removes both afterwards and also clears the local owner tables. Without a database it checks the unavailable state and skips the rest. It also checks that a blocked localStorage sign-out notification does not leave private profile data visible in another tab. In a copy with no dotenv files, export the local values from `supabase status`, then build and test.

```bash
export SUPABASE_URL=http://127.0.0.1:54321 SUPABASE_PUBLISHABLE_KEY=<local publishable key>
export OWNER_TEST_SERVICE_KEY=<local service role key>
pnpm build && pnpm test:e2e
```

Import the seed into the local database first, or catalogue pagination checks fail. The test refuses non-loopback addresses. The service key is used by the test process only.

Run owner tests against a disposable local stack. The fixtures clear owner tables, so use a fresh local project instead of a restored developer database. Run the pre-planner case separately from the latest-schema suite to cover both schema versions.

The planner suite checks two signed-in browser contexts, approved import with a verified download, stale revisions, encrypted offline recovery, sign-out and raw HTML privacy. To check the code against a local stack with only migrations through `20261128000000` applied, run this focused case against the production build before applying the planner migration locally.

```bash
OWNER_TEST_BEFORE_PLANNER_MIGRATION=1 pnpm test:e2e tests/owner.spec.ts -g 'protects browser plans before'
```

## Local browser suite

Local browser tests run on installed Google Chrome (`channel: "chrome"` in `playwright.config.ts`); Firefox and WebKit checks are no longer run locally, and CI uses Playwright's bundled Chromium. Run the focused workspace suites against a production build in the isolated copy:

```bash
pnpm test:e2e tests/accessibility.spec.ts tests/academic.spec.ts tests/applications.spec.ts tests/ielts.spec.ts
```

The focused suite covers keyboard focus, theme contrast tokens, 320- and 390-pixel widths, discovery, local backups and exports, and IELTS study progress. The full suite additionally exercises recording with a simulated microphone.
