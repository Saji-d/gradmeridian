# GradMeridian development context

Follow the shared [development instructions](AGENTS.md). GradMeridian is a Phase 1 local foundation for international graduate study discovery and IELTS preparation. Use Next.js, TypeScript and checked-in verified JSON for the app, PostgreSQL migrations for the future data layer and standard-library Python for offline worker checks. Keep responsibilities in their existing directories. Maintain $0 infrastructure.

Use reviewed official evidence for factual changes. Keep unknowns and conflicting scopes visible. Keep personal data and secrets out of the repository. Respect RLS and explicit publishing permissions. Worker scope in Phase 1 is registry and seed validation, a bounded fetch helper and a dry-run workflow.

Use `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`. Follow [testing](docs/TESTING.md) for worker and migration checks, [architecture](docs/SYSTEM_ARCHITECTURE.md) for repository layout, [security](docs/SECURITY_AND_PRIVACY.md) for authorization and the [roadmap](docs/ROADMAP.md) for phase scope.
