# Data collection pipeline

Phase 4 discovers work from the curated registry and reviewed programme and IELTS links. It checks exact permission, collects bounded evidence and sends changes through explicit human review. Catalog updates remain an owner-operated workflow.

```mermaid
flowchart LR
    S[Reviewed source registry] --> G{Automation permitted}
    G -->|Yes| F[Bounded HTTPS and robots checks]
    G -->|Unknown or restricted| M[Manual verification]
    F --> E[Extract and normalize candidate facts]
    M --> E
    E --> D[Deduplicate provider scholarship and cycle identities]
    D --> R[Operator verifies evidence and resolves conflicts]
    R --> P[Operator curates seeds and imports reviewed changes]
    P --> H[Record provenance and monitor freshness]
```

The discovery trial makes up to two probes per run at 10:57 UTC on Monday, Wednesday and Friday. The job, including manual dispatch, is restricted to the canonical repository’s default branch. [Source cadence and trial capacity](WORKER_ARCHITECTURE.md#trial-capacity)

## Scholarship verification lifecycle

```mermaid
stateDiagram-v2
    [*] --> Candidate
    Candidate --> OfficiallySourced: Provider evidence
    Candidate --> NeedsReview: Missing or ambiguous
    OfficiallySourced --> Verified: Confirm scope and facts
    OfficiallySourced --> NeedsReview: Conflicting sources
    Verified --> Stale: Refresh due or source unavailable
    Stale --> Verified: Rechecked against official source
    Stale --> NeedsReview: Changed evidence
    NeedsReview --> OfficiallySourced: Resolve and document
    Verified --> Archived: Call superseded
    Archived --> [*]
```

Keep the last approved facts available with freshness context when collection fails. Preserve previous cycles and evidence. Record date precision, source timestamp and verification scope. Rate limits and repeated failures should pause the source and prompt manual review. See [worker architecture](WORKER_ARCHITECTURE.md).
