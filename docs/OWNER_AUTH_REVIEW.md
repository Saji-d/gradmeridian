# Owner authentication security review

**Scope:** `owner-auth` branch changes and `.private/OWNER_AUTH.md`; reviewed 2026-11-26. No cloud project, deployment, commit, or push was used.

## Findings

| # | Severity | File | Lines | Finding | Status |
|---|----------|------|-------|---------|--------|
| 1 | 🟡 MEDIUM | `src/features/owner/forms.tsx`, `src/features/profile/storage.tsx` | 46-61, 69-96 | If localStorage rejects the sign-out notification, another open tab could keep the private profile visible in memory. | Fixed: broadcast sign-out across tabs, retain the storage event, and reload on focus when BroadcastChannel is unavailable. Added a browser regression case that forces the storage write to fail. |

## Security review

- **Database boundary:** `owner_private.owner` is not granted to API roles. `public.owner_profile` has RLS and grants only the operations needed by authenticated callers; its policy requires both the caller's `auth.uid()` and `public.is_owner()`. The security-definer RPC has an empty `search_path`, and execution is limited to `authenticated`. There are no owner-profile views or exposed private schema.
- **Other users, anon, forged IDs and direct calls:** the SQL suite exercises pre-designation, owner, second-account, anonymous, cross-user IDs and direct table operations. The browser suite contains Data API/RPC and non-owner sign-in checks, but its local-stack cases could not run in this environment (see verification). Writes also now check `is_owner()` in the server action; RLS remains authoritative.
- **Server actions/routes:** sign-in checks the designated owner before setting cookies; password change and profile writes check owner status server-side. Sign-out only clears/revokes the caller's own session. The owner route exposes no profile to guests; there are no other owner-data route handlers.
- **Sessions and request protections:** access and refresh cookies are HttpOnly, SameSite=Lax, Secure in production, and scoped to `/`. The proxy renews when the shorter-lived access cookie is absent and clears refused refresh cookies. Next.js Server Actions enforce Origin/Host checks; no cross-origin allowlist is configured. Redirect destinations are fixed paths. Login errors are generic apart from a provider `429` message.
- **Brute force:** the app has no separate per-client rate limiter or CAPTCHA; it relies on Supabase Auth throttling and maps `429` to a generic retry-later message. Since sign-in requests originate from the hosting server, provider IP limits are shared. This is a documented operational limitation, not an owner-data bypass.
- **Private data and headers:** owner pages are dynamic, no-store and noindex; profile data is returned only to an authorized session and held in page memory. Tokens stay in server-side code and HttpOnly cookies; inputs are sent in request bodies, not URLs or logs. Global CSP, HSTS, no-referrer, nosniff, frame and permissions headers are configured. The source/docs secret-pattern scan found no credential or personal-identifier matches.
- **Guest behavior and setup:** guest browser-profile behavior remains covered by desktop and mobile Playwright cases. The owner SQL step now requires exactly one matching Auth email and an empty owner slot; the migration suite executes the same guarded SQL with fictional users. It cannot silently replace an existing owner.

## Verification

- `pnpm lint`, `pnpm typecheck`, `pnpm test`: passed; 39 unit tests.
- `pnpm build` with project dotenv files temporarily unavailable: passed. Private workspace routes were reported as dynamic.
- `pnpm test:e2e` against the production build without database variables: 26 passed, 5 skipped. Desktop and mobile guest flows passed. The owner-specific local-Auth tests, including the new cross-tab regression case, were skipped.
- `pnpm audit`: no known vulnerabilities.
- `python3 -m unittest discover -s workers/tests -v`: 24 passed; `python3 -m workers --source erasmus-plus`: validation and offline dry run passed.
- `./scripts/check-migrations.sh`: passed, including owner setup SQL, RLS, forged IDs, role grants and `search_path`.
- Local Supabase startup was attempted but the configured PostgREST image `v17.1` could not be pulled from the registries. The partial local stack was stopped; no containers remain. No fictional users were created in that stack. The isolated PostgreSQL migration check ran in its own temporary container and removed it.
- The environment had Node 26.13.1 and Python 3.15.2 rather than the declared Node 24 runtime. Hosted dashboard menu/settings were not verified.

## Remaining risks and recommendation

Copied access tokens remain usable until JWT expiry if revocation fails; applications and IELTS progress remain browser-local and are not cleared on sign-out. Provider throttling is shared through the hosting IP. No hosted project was accessed.

**Recommendation: hold merge until the owner desktop/mobile Playwright suite passes against a working local Supabase stack.** The current PostgREST image reference prevented that integration run; SQL role/RLS checks and no-database guest browser checks passed.

## Follow-up: signed-in suite against the local stack (2026-11-26)

Run against the current tree in a copy with no dotenv files, Node 24, with fictional users only. No cloud project, deployment, commit or push was used.

- **Startup cause:** the untracked `supabase/.temp` folder holds version pins from a linked project, including PostgREST `v17.1`, which could not be pulled. The copy omits that folder; the CLI then starts PostgREST `v16.6`. The hosted project's PostgREST version was therefore not exercised.
- **Database:** all six migrations applied and the public seed imported. `supabase/tests/owner_profile.sql` passed against the stack database, and `./scripts/check-migrations.sh` passed.
- **Playwright with the local stack:** full suite 30 passed, 1 skipped (the no-database case, covered by the run above). The owner cases passed on desktop and mobile, including password change and the built-output check.
- **Test defect fixed:** the cross-tab regression for finding 1 patched `localStorage` before navigating to `/owner`, so the patch was discarded and sign-out was never blocked. `tests/owner.spec.ts` now patches after navigation and asserts that the notification key was not written. The owner suite then passed (6 passed, 1 skipped). With the BroadcastChannel message removed from a scratch copy, the desktop case failed as expected. No application code changed.
- `pnpm lint` and `pnpm typecheck` passed.
- **Cleanup:** fictional users removed and the stack stopped; no containers remain. The local database volume is kept.

The merge hold above, pending the signed-in desktop and mobile suite, is satisfied. Hosted dashboard settings and the focus fallback for browsers without BroadcastChannel remain untested.
