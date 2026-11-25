# Phase 5 review

Phase 5 makes Profile, Settings and My Matches publicly accessible. The server supplies the reviewed scholarship catalogue and the current UTC date. Browser code reads and validates a versioned local profile and preference record and computes matches. No personal values are sent to the app server, the catalogue API, URLs or analytics. The UI explains the browser-profile boundary and the lack of sync.

- Profile and Settings start with no nationality or destination restrictions. A valid JSON import replaces the profile and any included preferences. The browser downloads a versioned backup. Confirmed clearing removes the profile and preferences from that origin’s storage.
- Corrupt or unsupported storage falls back to an empty profile and shows an explanation. Blocked or full storage reports failed operations. Failed writes retain the existing saved value and editor draft.
- My Matches presents mandatory outcomes, weighted alignment, completeness, gaps, source evidence and documents. Bangladesh route details appear only after matching citizenship. Date-sensitive rules require the exact reviewed cycle and review date and expire after 366 days.
- The unfinished account implementation and its migration and SQL tests were removed. The Phase 1–4 migrations remain in place. Production retains the existing strict nonce-based CSP.

See [decision 0004](decisions/0004-browser-only-profile.md), [profile JSON format](PROFILE_IMPORT.md) and [eligibility rules](ELIGIBILITY_MATCHING.md).

## Verification

| Check | Result |
| --- | --- |
| Lint, TypeScript and unit tests | Passed with Node 24 in a source copy without dotenv files. 21 unit tests passed |
| Production builds and Playwright | Both production builds passed. All 15 Playwright tests passed in each mode |
| Browser data boundary | Desktop Chromium and Pixel 7 emulation inspected request URLs, methods, headers and bodies. The profile workflow issued only GET requests and no request contained the test profile or preference values |
| Dependency audit | No known vulnerabilities in the resolved dependencies |
| Python | Offline registry validation and 19 unit tests passed |
| PostgreSQL | All Phase 1–4 migrations and RLS tests passed in disposable PostgreSQL 17 |

The database-backed run used local PostgreSQL and PostgREST with a loopback adapter for the catalogue API path and a fictional publishable key. The Supabase CLI’s requested PostgREST image was unavailable. Verification used fictional profile data and the repository’s reviewed public catalogue. Cloud services and production were outside the verification scope.

## Diff review

The nationality regression tests failed when the country guard was inverted in a disposable copy, and the original code was restored. Desktop and mobile screenshots of all three pages were inspected. The final review checked the former sign-in and export URLs, server routes and actions, dependencies, unshipped migration, browser storage operations, CSP and documentation. The only database ownership fixtures and table policies left are from Phase 1–4. The workspace uses plain browser storage, so another person using the same browser profile can read it, and clearing site data or changing origins can remove access to it. Exported files are managed independently.
