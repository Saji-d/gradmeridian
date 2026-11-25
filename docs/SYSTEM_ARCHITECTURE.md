# System architecture

Next.js App Router and React provide a shared shell and route groups for Study Abroad and IELTS. TypeScript and Zod support typed boundaries. Tailwind CSS, shadcn-style primitives and Lucide support the interface. PostgreSQL provides relational integrity and indexed text search for the future runtime catalog. The local app can render directly from versioned JSON without a database or account.

```mermaid
flowchart LR
    B[Browser] --> N[Next.js App Router]
    S[Reviewed JSON seeds] --> N
    N -. Later scoped requests .-> P[Supabase Auth and Postgres]
    R[Source registry] --> W[Python validation worker]
    W --> V[Offline validation report]
    W -. Phase 4 review and publish .-> P
```

## Application module boundaries

```mermaid
flowchart TD
    A[Shared navigation and dashboard] --> B[Study Abroad]
    A --> C[IELTS Academy]
    B --> D[Scholarships countries universities programmes]
    B -. Later .-> E[Matching and application management]
    C --> F[Format skills resources and external mocks]
    C -. Later .-> G[Practice planning and progress]
    A -. Later owner session .-> H[Profile and administration]
```

## Repository layout

`src/app/` holds routes and route layouts. `src/components/` holds reusable UI, layout and shared primitives. `src/lib/` holds shared data and utilities. As needed, use `src/features/` for dashboard, scholarships, universities, countries, programs, matching, applications, documents, notifications, IELTS, profile and admin. Add `src/server/`, `src/db/`, `src/hooks/`, `src/types/` or `src/styles/` when the relevant server, data, interaction or styling logic warrants a shared home.

`data/` stores reviewed seed and source JSON, `workers/` contains offline Python entry points and tests, and `supabase/migrations/` owns versioned SQL. `tests/` contains application tests, `scripts/` local verification commands, `public/` static public assets and `.github/workflows/` CI definitions.

## Authentication and authorization

```mermaid
sequenceDiagram
    actor Owner
    participant App as Next.js server
    participant Auth as Supabase Auth
    participant DB as Supabase Data API and RLS
    Owner->>App: Sign in with provisioned account
    App->>Auth: Validate credentials and session
    Auth-->>App: Trusted owner identity
    Owner->>App: Request private data
    App->>DB: User-scoped request with JWT
    DB-->>App: Rows allowed by owner policies
    App-->>Owner: Private response
```

## Personal data boundaries

```mermaid
flowchart LR
    B[Anonymous browser] --> C[Approved catalog and resources]
    O[Provisioned owner] --> S[Authenticated server boundary]
    S --> P[(Owner-scoped profile and saved records)]
    W[Worker with no personal data] --> R[Registry and reviewed public sources]
    R -. Future controlled publication .-> C
    M[Migration operator] --> A[(Private provenance and audit)]
```

The authentication flow and runtime private routes are design targets. The migration already constrains direct table privileges and RLS, with a local SQL test. See [security and privacy](SECURITY_AND_PRIVACY.md), [deployment](DEPLOYMENT.md) and the [offline architecture walkthrough](architecture.html).
