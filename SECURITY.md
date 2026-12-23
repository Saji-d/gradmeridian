# Security policy

## Reporting a vulnerability

Please do not open a public issue for a security problem. Use GitHub's private reporting instead: open the **Security** tab of this repository and choose **Report a vulnerability**.

Include the affected file or route, what you observed, and enough sanitised detail to reproduce it. Leave credentials, personal records and working exploit code out of the report.

This is a solo-maintained project. I aim to acknowledge a report within a week and will say when a fix ships.

## Scope

In scope: the Next.js app, the Supabase migrations and row-level security policies, and the Python worker scripts in this repository.

Out of scope: the third-party providers whose scholarship pages are linked, and any deployment you run yourself with your own keys.

## Keeping your own deployment safe

- The default app needs no secrets. Never commit `.env.local` or a Supabase service-role key.
- `SUPABASE_SERVICE_ROLE_KEY` is only for the import script. Keep it out of the browser and out of CI logs.
- Run the migrations in `supabase/migrations/` as they are. They keep the owner tables behind row-level security.

See the [security and privacy design](docs/SECURITY_AND_PRIVACY.md) for authorisation, ingestion and data lifecycle boundaries.
