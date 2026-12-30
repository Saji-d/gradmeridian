# System architecture

Next.js App Router and React provide a shared shell and route groups for Study Abroad and IELTS. TypeScript and Zod support typed boundaries. Tailwind CSS, shadcn-style primitives and Lucide support the interface. Supabase Postgres holds normalized scholarship cycles and reviewed evidence. The Next.js server validates optional reads of the published catalogue and falls back to checked-in seeds. A separate authenticated server path uses Supabase Auth and owner-only row-level security to sync the site owner’s profile and saved work. PostgreSQL matches search terms in database mode, and the app applies shared filters, sorting and pagination. The local app can render directly from versioned JSON without a database or account.

```mermaid
flowchart LR
    B[Browser] --> N[Next.js App Router]
    S[Reviewed JSON seeds] --> N
    N -. Optional catalogue reads .-> P[Supabase Data API and Postgres]
    N -. Owner sign-in and private sync .-> A[Supabase Auth and owner records]
    R[Source registry] --> W[Bounded Python worker]
    W --> V[Review evidence]
    V --> H[Operator verifies official sources]
    H --> S
    S -. Operator imports reviewed seeds .-> P
```

## Application module boundaries

```mermaid
flowchart TD
    A[Shared navigation and dashboard] --> B[Study Abroad]
    A --> C[IELTS Academy]
    B --> D[Scholarships countries universities programmes]
    B --> E[Browser My Matches]
    C --> F[Format skills resources and external mocks]
    C -. Later .-> G[Practice planning and progress]
    A --> H[Profile and settings]
```

## Repository layout

`src/app/` holds routes and route layouts. `src/components/` holds reusable UI, layout and shared primitives. `src/lib/` holds shared data and utilities. As needed, use `src/features/` for dashboard, scholarships, universities, countries, programs, matching, applications, documents, notifications, IELTS, profile and admin. Add `src/server/`, `src/db/`, `src/hooks/`, `src/types/` or `src/styles/` when the relevant server, data, interaction or styling logic warrants a shared home.

`data/` stores reviewed seed and source JSON, `workers/` contains offline Python entry points and tests, and `supabase/migrations/` owns versioned SQL. `tests/` contains application tests, `scripts/` local verification commands, `public/` static public assets and `.github/workflows/` CI definitions.

## Personal data boundary

```mermaid
flowchart LR
    S[Next.js server] -->|Public catalogue and UTC date| M[Matching in the browser]
    F[Profile and Settings] -->|Validate and save| L[(Browser local storage)]
    L --> M
    M --> R[My Matches]
    J[Local JSON file] <-->|Import and download| F
    O[Signed-in owner workspace] <-->|Private sync| S
    S <-->|Owner session and RLS| P[Supabase Auth and owner records]
```

The public catalogue comes from the published Supabase snapshot when configured and available, or from checked-in seeds. Visitor profiles, preferences, imported data and computed matches stay in the browser. The browser can export them to a local file or clear them after confirmation. See [security and privacy](SECURITY_AND_PRIVACY.md), [deployment](DEPLOYMENT.md) and the [offline architecture walkthrough](architecture.html).
