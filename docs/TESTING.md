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

The migration script creates a throwaway PostgreSQL 17 container with no published ports or network, marks its database for fixtures, and removes the container and anonymous volume on exit. It tests that fixtures reject an unmarked database, a missing opt-in and a TCP connection before checking RLS, repeat imports and retained cycles.

Inspect wide and narrow application views after UI changes. Verify links, keyboard navigation, empty states and visible evidence labels on both modules. See [implementation status](IMPLEMENTATION_STATUS.md).

## Phase 5

Run the production build and Playwright suite in an isolated copy containing no dotenv files. Test once with both database variables unset and again with the loopback Data API and publishable key configured. The profile suite covers desktop Chromium and a mobile Chromium viewport, checks neutral defaults, edits, matches, valid and invalid JSON imports, export and confirmed clearing. It also checks that browser storage failures are reported and that requests carry no profile values. The existing migration check covers Phase 1–4 RLS and catalogue operations. Stop the local database stack after testing.

## Owner sign-in

The owner browser suite creates fictional accounts, clears fixture owner tables, and removes the synthetic users afterwards. Run it from a checkout without dotenv files. For the guest suite, leave the Supabase and owner-test variables unset.

For configured runs, create a fresh temporary Supabase project from the repository root. Use its dedicated project name, ports and volume. Keep the default `GradMeridian` project, restored backups and hosted databases outside this procedure.

```bash
fixture_dir=$(mktemp -d)
mkdir "$fixture_dir/supabase"
cp -r supabase/migrations "$fixture_dir/supabase/"
sed -e 's/"GradMeridian"/"gradmeridian-fixture"/' -e 's/54321/55321/' -e 's/54322/55322/' \
  supabase/config.jsonc > "$fixture_dir/supabase/config.jsonc"
(cd "$fixture_dir" && npx --yes supabase@3.4.0 start -x studio,mailpit,realtime,storage-api,imgproxy,edge-runtime,logflare,vector,postgres-meta,supavisor)
docker exec supabase_db_gradmeridian-fixture psql -X -v ON_ERROR_STOP=1 -U postgres \
  -c "comment on database postgres is 'GradMeridian disposable fixture database';"
```

Use the fixture stack's publishable and service-role keys from `supabase status` in that temporary directory. Import the checked-in catalogue into the fixture API so pagination checks exercise the configured Data API. Keep secrets in the local shell.

```bash
export SUPABASE_URL=http://127.0.0.1:55321 OWNER_TEST_DISPOSABLE=1
read -rs -p 'Fixture publishable key: ' SUPABASE_PUBLISHABLE_KEY; export SUPABASE_PUBLISHABLE_KEY
read -rs -p 'Fixture service-role key: ' OWNER_TEST_SERVICE_KEY; export OWNER_TEST_SERVICE_KEY
SUPABASE_SERVICE_ROLE_KEY="$OWNER_TEST_SERVICE_KEY" pnpm import:scholarships
pnpm build && pnpm test:e2e
(cd "$fixture_dir" && npx --yes supabase@3.4.0 stop --no-backup)
```

Before creating accounts or running fixture SQL, the browser suite requires the explicit environment opt-in, a loopback API mapped to the dedicated local Docker gateway, the dedicated database volume and the database marker. The SQL fixtures also require the marker, a Unix socket connection and `psql -v disposable_fixture=1`. Apply SQL fixtures through the migration script. Use a fresh stack for each schema version.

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
