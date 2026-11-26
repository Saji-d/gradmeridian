# GradMeridian development context

Follow the shared [development instructions](AGENTS.md). GradMeridian is a deployed site for international graduate study discovery and IELTS preparation, with no visitor accounts and one owner sign-in for a private profile ([decision 0005](docs/decisions/0005-owner-sign-in.md)). Use Next.js, TypeScript and checked-in verified JSON for the app, PostgreSQL migrations for the published catalogue and standard-library Python for worker checks. Keep responsibilities in their existing directories. Maintain $0 infrastructure.

Read the owner requirements in [AGENTS.md](AGENTS.md#owner-requirements) and the current phase in the [improvement roadmap](docs/IMPROVEMENT_ROADMAP.md) before planning work. Do not start a new phase without the owner's approval.

Use reviewed official evidence for factual changes. Keep unknowns and conflicting scopes visible. Keep personal data and secrets out of the repository. Respect RLS and explicit publishing permissions. Workers validate the registry and seeds and run a bounded, review-only sync.

Use `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Follow [testing](docs/TESTING.md) for worker and migration checks, [architecture](docs/SYSTEM_ARCHITECTURE.md) for repository layout, [security](docs/SECURITY_AND_PRIVACY.md) for authorization and the [roadmap](docs/ROADMAP.md) for phase scope.
