# Contributing

Thanks for looking. Bug reports, data corrections and small fixes are welcome.

## Before you start

- For anything larger than a small fix, open an issue first so we can agree on the approach.
- For a **data correction** (a deadline, an eligibility rule, a broken link), cite the official provider page. Records here are summaries and the provider's page is the source of truth.
- Do not add content copied from a publisher, a paid test or a source that forbids reuse. Link to it instead.

## Set up

Node 24 and pnpm 12.23.0 (see `packageManager` in `package.json`).

```sh
pnpm install --frozen-lockfile
pnpm dev
```

The default app runs from the JSON in `data/seeds/` and needs no environment variables. See [.env.example](.env.example) for the optional Supabase settings.

## Check your change

Run these before opening a pull request. CI runs the same checks.

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chrome  # install the Google Chrome channel used by playwright.config.ts
pnpm test:e2e
python3 -m workers --source erasmus-plus
python3 -m unittest discover -s workers/tests -v
```

## Pull requests

- Keep each pull request focused on one change.
- Say what you ran and what it showed.
- Add or update a test when behaviour changes.
- By contributing you agree your work is released under the [MIT licence](LICENSE).
