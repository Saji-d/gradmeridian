# 0004. Keep visitor profiles in the browser

Accepted for Phase 5. This decision supersedes the visitor identity and personalization provisions in sections 16 and 29 of the original product requirements, and the earlier private-data access direction in decision 0002.

GradMeridian is public. Visitors can use Profile, Settings and My Matches without registering or signing in. The server supplies the reviewed public catalogue. The browser validates and stores a versioned profile and destination settings and evaluates them locally. Profile fields and derived matches stay out of requests, URLs, logs and analytics.

A profile belongs to a browser profile on a single site origin. Anyone with access to that browser profile can see it. Visitors can move their data using a local JSON download and import, or clear it after confirmation. Browser storage can be blocked, cleared or exhausted. The app reports storage failures and starts with neutral fields and preferences.

This design avoids centralized personal data, account operations and new database infrastructure. It gives up cross-device sync and account recovery. The Phase 1–4 migrations remain deployed as originally written. Phase 5 adds no database migration.
