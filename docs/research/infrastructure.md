# GradMeridian infrastructure research

Verified 2026-11-25. Versions are stable npm registry `latest` results from `npm view <pkg> version engines peerDependencies --json`. Compatibility conclusions are based on package declarations and upstream docs. A resolved dependency installation, production build and hosted smoke test remain Phase 2 work.

| Package | Stable version | Compatibility and adoption | Registry source |
|---|---:|---|---|
| Next.js | 16.4.6 | App Router. Node ≥20.9. Peers admit React and React DOM 19.3.1 and Playwright 1.65.1. | [next](https://registry.npmjs.org/next/latest) |
| React / React DOM | 19.3.1 / 19.3.1 | Pin together. React DOM declares React ^19.3.1. | [react](https://registry.npmjs.org/react/latest), [react-dom](https://registry.npmjs.org/react-dom/latest) |
| Tailwind / PostCSS plugin | 4.3.5 / 4.3.5 | Use matching v4 packages. Verify rendered components on supported modern browsers. | [tailwindcss](https://registry.npmjs.org/tailwindcss/latest), [@tailwindcss/postcss](https://registry.npmjs.org/@tailwindcss%2fpostcss/latest) |
| shadcn CLI | 4.23.0 | CLI requires Node ≥20.18.1. Generated components are project source. Upstream documents Tailwind 4 and React 19. | [shadcn](https://registry.npmjs.org/shadcn/latest), [Tailwind 4 guide](https://ui.shadcn.com/docs/tailwind-v4) |
| Drizzle ORM / Kit | 0.45.4 / 0.31.11 | ORM metadata lists pg ≥8 and postgres ≥3. Keep Drizzle where SQL access adds value. Smoke-test migration and PostgreSQL introspection together. | [drizzle-orm](https://registry.npmjs.org/drizzle-orm/latest), [drizzle-kit](https://registry.npmjs.org/drizzle-kit/latest) |
| Zod | 4.6.7 | Validate request/env boundaries and exchanged data. Exercise schema inference in the chosen compiler. | [zod](https://registry.npmjs.org/zod/latest) |
| Vitest / Vite | 5.1.1 / 8.3.8 | Vitest accepts Vite 8. Both accept Node 24. Unit-test logic and synchronous components. Use browser tests for async Server Components per Next.js guidance. | [vitest](https://registry.npmjs.org/vitest/latest), [vite](https://registry.npmjs.org/vite/latest), [Next.js Vitest guide](https://nextjs.org/docs/app/guides/testing/vitest) |
| Playwright Test | 1.65.1 | Node ≥20. Use for app E2E. Python worker binding should be pinned independently when a browser adapter is needed. | [@playwright/test](https://registry.npmjs.org/@playwright%2ftest/latest) |
| ESLint / eslint-config-next | 10.15.0 / 16.4.6 | Config declares ESLint ≥9 and TS ≥3.3.1. ESLint 10 accepts Node 24. Validate resolved plugin peers and execute the ESLint CLI. | [eslint](https://registry.npmjs.org/eslint/latest), [eslint-config-next](https://registry.npmjs.org/eslint-config-next/latest) |
| TypeScript | 7.0.2 | Latest registry version. Full Next.js, Drizzle and linter-plugin compatibility unverified. Use 5.9.3 as the conservative baseline until the 7.x candidate passes a production build, typecheck, lint and migration gate. | [typescript latest](https://registry.npmjs.org/typescript/latest), [typescript 5.9.3](https://registry.npmjs.org/typescript/5.9.3) |
| pnpm | 12.23.0 | Vercel lists pnpm 12 as supported. Pin the exact version via packageManager and Corepack, use frozen lockfile installs, and inspect build logs because lockfile-based inference can select another major. | [pnpm](https://registry.npmjs.org/pnpm/latest), [Vercel package managers](https://vercel.com/docs/package-managers) |

## Recommended architecture and adoption risks

```mermaid
flowchart LR
  O[Approved official sources] --> F[GitHub Actions Python fetch and validate]
  F --> R[Review evidence]
  R --> H[Operator verifies sources and curates seeds]
  H --> J[Reviewed JSON seeds]
  J --> V[Vercel Hobby Next.js]
  J -. Operator import .-> S[(Supabase published catalogue)]
  S -. Optional reads .-> V
  V <-->|Owner sign-in and private sync| P[Supabase Auth and owner records]
  V --> B[Browser]
  B --> L[Visitor profile and matching]
```

- Pin Node 24.x across local tooling, CI, Vercel builds and functions. Use matching Node type definitions. Verify frozen install, typecheck, lint, unit tests, production build, Chromium E2E and one test migration before adopting the full package set. Compatibility of the resolved transitive tree and browser binaries is unverified. Keep Playwright Chromium only in routine CI and enable browser extraction only after source approval and egress controls pass. [Vercel Node versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
- Use PostgreSQL full-text search with a GIN index, add pg_trgm for measured query needs and avoid a search service. Keep visitor profile data in the browser, use the public Data API for optional catalogue reads and use authenticated owner-only policies for private sync. Keep worker output in review reports and catalogue import credentials in the operator’s local process. For a serverless SQL path, start at one client per instance with shared transaction pooling and disable prepared statements. Use direct IPv6 for migrations and dumps when available and test shared session mode as the IPv4 path. Effective connection capacity is project configuration dependent. Confirm actual pool and client limits in the Dashboard before launch. [Supabase connections](https://supabase.com/docs/guides/database/connecting-to-postgres), [Pooling limits](https://supabase.com/docs/guides/database/connecting-to-postgres/pooling-and-limits)
- Keep GitHub source private and personally owned if using Vercel Hobby Git integration. Run Python workers in Actions only. No production LLM, separate cron, SMTP, analytics or upload dependency is needed for launch. Keep encrypted offline backups of operator-managed public catalogue and review data. Keep Lucide, Recharts and Python parsing libraries as ordinary package dependencies when used. Start with a small HTML parser and avoid a browser pipeline for sources that expose usable public HTML or feeds. [Vercel Git limits](https://vercel.com/docs/limits), [Vercel acceptable use](https://vercel.com/legal/acceptable-use-policy)
- Treat Vercel Hobby's content terms as a deployment gate. Verify Model Training opt-out before deploying personal features. Keep a local deployment and sanitized public snapshot available for quota, hosting or privacy fallback. [Vercel Terms](https://vercel.com/legal/terms)

See [Free-tier budget](../FREE_TIER_BUDGET.md) for provider caps and outage recovery and [Security and privacy](../SECURITY_AND_PRIVACY.md) for launch controls.
