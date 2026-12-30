# GradMeridian security and privacy

The app is public. Visitors use it without signup or sign-in; their profile, applications, checklists, shortlists, IELTS progress and derived matches stay in that browser. The site owner alone can sign in. The owner's profile and saved work sync privately to server records under owner-only row level security ([decision 0005](decisions/0005-owner-sign-in.md), [decision 0006](decisions/0006-owner-saved-work.md)).

## Owner sign-in and private profile

- Exactly one account is the owner, designated by an operator in `owner_private.owner`. The app has no sign-up, invitation, email reset or provider sign-in. Another account that signs in is signed out at once and receives no cookie.
- `public.owner_profile` is readable and writable only by the owner's id under row level security. Other authenticated accounts and anonymous callers cannot read, change, create or infer a row, including under the owner's id. This holds even while sign-ups are open. Turn sign-ups off once the owner has signed in.
- The app uses the publishable key with the owner's token and never a service key. Tokens are in HttpOnly, SameSite=Lax cookies, Secure in production. Owner sign-in and private sync requests to Supabase are uncached. Server Function logging is disabled, and credentials and profile values travel only in request bodies.
- `/owner`, Profile, Settings and My Matches are dynamic, no-store and noindex. The profile reaches only a response to the signed-in owner and is held in page memory, never in browser storage.
- Sign-out revokes the session, removes the cookies, reloads this tab and makes other open tabs drop the profile through a cross-tab message, with storage-event and focus fallbacks. A copied access token stays valid until it expires, at most the project's JWT lifetime.
- The owner's applications, documents, bookmarks and IELTS progress are stored in `public.owner_record` under the same owner-only policy, held in page memory while signed in and hidden at sign-out ([decision 0006](decisions/0006-owner-saved-work.md)). Data saved in the browser before sign-in stays there until the owner moves or removes it. Visitors' data stays in their browser. Downloaded JSON files are the owner's to protect.
- Sign-in attempts reach Supabase from the hosting server, so its rate limits are shared by all visitors. Use a long, unique password.

## Browser data lifecycle

- Profile and destination preferences are validated together under a versioned Zod schema in local storage. There is no default nationality or excluded destination. Corrupt and unsupported records are ignored with a visible message. Blocked storage and quota failures are reported and failed saves preserve the form draft.
- For visitors, profile input, imported files, preferences and derived matches stay in the browser. They never enter server requests, URLs, cookies, logs or analytics. The signed-in owner's profile and preferences are sent to the owner-only profile endpoint and stored in `public.owner_profile`; the owner's saved work is stored in `public.owner_record`. The server passes the public catalogue and current UTC date to the browser. Sorting and filtering run locally.
- Anyone using the same browser profile and site origin can see visitor-local saved details. Visitor data is never synced. Export downloads a JSON file directly from the browser. Import validates the file locally before replacing saved data. Clearing profile data requires confirmation and removes the profile and preferences from this browser. Downloaded files and separate bookmarks are managed independently.

- Application detail IDs live in URL fragments and stay out of HTTP requests. Applications and reusable document preparation share a backup. Shortlists and IELTS records have separate local backups.
- The speaking workspace asks for microphone access after a visitor action. Its tracks stop when recording stops or the workspace closes. A saved recording stays in the browser and can be removed or included in the IELTS backup.

## Catalogue access

The app uses a publishable key for optional server-side catalogue reads. RLS and least-privilege grants limit the public role to published data and allowed RPCs. Drafts, evidence and worker review records stay in the operator schema. Visitor browser workspaces have no server persistence; owner profile and saved work use `public.owner_profile` and `public.owner_record`. The app has no path into the legacy owner-scoped tables. Keep public and anonymous Supabase signups disabled. Keep migration and import credentials separate from the runtime. [Database schema](DATABASE_SCHEMA.md)

## Fetching and rendering source material

- Worker jobs take approved source IDs and read a reviewed registry. Permit HTTPS on port 443 with canonical exact host and path scope, no embedded credentials, IP literals or automatic redirects. Validate each manually allowed redirect with the same rules and cap at three. Honor robots.txt and site terms, fail closed on ambiguous access, and stop on blocks, authentication or paywalls.
- Validate all resolved IPv4/IPv6 addresses and reject any non-global or special-purpose result, including loopback, local, private, reserved and metadata destinations. Pin the connection to the validated address while retaining normal hostname and certificate verification. Enforce network egress controls independently. Block proxy environment inheritance and keep database credentials out of the fetching process. If browser automation cannot enforce equivalent egress controls for every request, including subresources and alternate channels, use manual verification for that source. [OWASP SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- Cap connect/read and wall-clock times, compressed and decompressed bytes, and accepted content types. Disable external entities and network-capable parsers. Parse into a strict schema, store normalized text and render escaped. Allow validated HTTPS source links and use `rel="noopener noreferrer"` for new tabs. Use no remote embeds or server-side arbitrary image fetching.

## Browser controls and secrets

Production uses a request nonce, strict script policy, same-origin connections and no external scripts or analytics. The policy disallows object embedding, framing and base URL changes. Application, document, calendar, reminder, bookmark, profile, settings, matching and owner routes send no-store and noindex headers. HSTS, no-referrer, nosniff and the restricted Permissions Policy apply site-wide.

Keep deployment credentials in the environment or approved secret storage. Exclude credentials from source control, fixtures, error output and build logs. Use minimum workflow permissions and immutable third-party action pins. Audit the resolved dependencies and rotate exposed credentials. [Testing](TESTING.md) · [Deployment](DEPLOYMENT.md)
