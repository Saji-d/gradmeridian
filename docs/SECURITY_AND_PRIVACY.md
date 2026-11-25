# GradMeridian security and privacy

The app is public. Visitors use the app without signup or sign-in. The server serves approved catalogue records. The browser owns profile, application, checklist, shortlist and IELTS records and computes matches locally.

## Browser data lifecycle

- Profile and destination preferences are validated together under a versioned Zod schema in local storage. There is no default nationality or excluded destination. Corrupt and unsupported records are ignored with a visible message. Blocked storage and quota failures are reported and failed saves preserve the form draft.
- Profile input, imported files, preferences and derived matches stay in the browser. They never enter server requests, URLs, cookies, logs or analytics. The server passes the public catalogue and current UTC date to the browser. Sorting and filtering run locally.
- Anyone using the same browser profile and site origin can see saved details. Data is never synced. Export downloads a JSON file directly from the browser. Import validates the file locally before replacing saved data. Clearing profile data requires confirmation and removes the profile and preferences from this browser. Downloaded files and separate bookmarks are managed independently.

- Application detail IDs live in URL fragments and stay out of HTTP requests. Applications and reusable document preparation share a backup. Shortlists and IELTS records have separate local backups.
- The speaking workspace asks for microphone access after a visitor action. Its tracks stop when recording stops or the workspace closes. A saved recording stays in the browser and can be removed or included in the IELTS backup.

## Catalogue access

The app uses a publishable key for optional server-side catalogue reads. RLS and least-privilege grants limit the public role to published data and allowed RPCs. Drafts, evidence and worker review records stay in the operator schema. The browser workspaces have no server persistence and no path into the legacy owner-scoped tables. Keep public and anonymous Supabase signups disabled as defense in depth. Keep migration and import credentials separate from the runtime. [Database schema](DATABASE_SCHEMA.md)

## Fetching and rendering source material

- Worker jobs take approved source IDs and read a reviewed registry. Permit HTTPS on port 443 with canonical exact host and path scope, no embedded credentials, IP literals or automatic redirects. Validate each manually allowed redirect with the same rules and cap at three. Honor robots.txt and site terms, fail closed on ambiguous access, and stop on blocks, authentication or paywalls.
- Validate all resolved IPv4/IPv6 addresses and reject any non-global or special-purpose result, including loopback, local, private, reserved and metadata destinations. Pin the connection to the validated address while retaining normal hostname and certificate verification. Enforce network egress controls independently. Block proxy environment inheritance and keep database credentials out of the fetching process. If browser automation cannot enforce equivalent egress controls for every request, including subresources and alternate channels, use manual verification for that source. [OWASP SSRF prevention](https://cheatsheetseries.owasp.org/cheatsheets/Server_Side_Request_Forgery_Prevention_Cheat_Sheet.html)
- Cap connect/read and wall-clock times, compressed and decompressed bytes, and accepted content types. Disable external entities and network-capable parsers. Parse into a strict schema, store normalized text and render escaped. Allow validated HTTPS source links and use `rel="noopener noreferrer"` for new tabs. Use no remote embeds or server-side arbitrary image fetching.

## Browser controls and secrets

Production uses a request nonce, strict script policy, same-origin connections and no external scripts or analytics. The policy disallows object embedding, framing and base URL changes. Application, document, calendar, reminder, bookmark, profile, settings and matching routes send no-store and noindex headers. HSTS, no-referrer, nosniff and the restricted Permissions Policy apply site-wide.

Keep deployment credentials in the environment or approved secret storage. Exclude credentials from source control, fixtures, error output and build logs. Use minimum workflow permissions and immutable third-party action pins. Audit the resolved dependencies and rotate exposed credentials. [Testing](TESTING.md) · [Deployment](DEPLOYMENT.md)
