# Deployment design

Phase 1 runs locally. The diagram describes the later hosted path, pending owner approval and confirmation that the intended use fits the free plans.

```mermaid
flowchart LR
    D[Local development] --> B[Private repository]
    B -. Approved deployment .-> V[Vercel Hobby]
    U[Browser] --> V
    V -. Scoped API and Auth .-> S[Supabase Free]
    B --> A[GitHub Actions manual verification]
    A -. Later reviewed ingest .-> S
```

## Free-tier infrastructure dependencies

```mermaid
flowchart TD
    App[GradMeridian] --> Local[Node pnpm and curated seeds]
    App -. Host and caching .-> V[Vercel Hobby]
    App -. Data and provisioned Auth .-> S[Supabase Free]
    App -. Bounded checks .-> G[GitHub Actions included usage]
    V --> Policy[Quota monitoring and graceful pause]
    S --> Policy
    G --> Policy
```

## Local verification

Run `pnpm install --frozen-lockfile` and `pnpm dev` with the Node and pnpm versions declared in `package.json`. The environment example documents the zero-variable setup. Run `./scripts/check-migrations.sh` for a disposable database check.

## Later deployment steps

1. Review [free-tier limits](FREE_TIER_BUDGET.md) and [security requirements](SECURITY_AND_PRIVACY.md). Establish blocking usage budgets and have a local fallback.
2. Apply reviewed migrations using operator credentials. Disable public registration and anonymous Auth sign-ins. Verify grants, RLS and session handling before enabling private routes.
3. Disable Model Training in Vercel team settings before connecting a repository or uploading content. Vercel’s Hobby terms allow model training and related third-party sharing by default. Keep private profile data and academic records out of the deployment bundle. If the opt-out cannot be verified, keep using the local setup. [Vercel terms, sections 3–4](https://vercel.com/legal/terms)
4. Configure the approved Vercel Hobby project for the repository and build. Keep secrets in the provider's runtime scope when integration is needed. Verify caching, environment separation, headers and protected actions.
5. Confirm frontend and database health. Keep scheduled ingestion disabled through the manual review and dry-run stage. Treat shared-quota outages as stale data and fall back to the local snapshot.
