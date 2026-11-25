# Worker architecture

Phase 1 ships standard-library Python. The registry loader validates source IDs and permission metadata. The seed validator checks record identity, dates, references and evidence structure. CI runs the same checks and fetch planning manually, without production credentials.

```mermaid
flowchart TD
    M[Manual dispatch or local command] --> V[Validate registry and seeds]
    V -->|Invalid| X[Fail with diagnostic]
    V -->|Valid| D[Resolve registered source]
    D --> O[Report permission and dry-run plan]
    O -. Future explicitly enabled invocation .-> A[Check approved HTML permission]
    A --> R[Pinned HTTPS robots policy]
    R --> F[Same scope HTTPS and bounded redirects]
    F --> B[Return bounded HTML bytes to trusted caller]
```

`python3 -m workers --source erasmus-plus` validates and prints the dry-run plan with no DNS or HTTP. The internal helper checks source permission, HTTPS port, same host and path, DNS destinations, TLS hostname, redirects, robots rules, MIME type and streaming byte cap. Tests simulate evidence and transport offline. Keep live execution behind a separately bounded process and network egress policy when it is introduced. The current helper checks elapsed time between reads, with socket operation timeouts. System DNS and response headers can take longer than its elapsed-time checks alone can enforce.

Phase 4 owns discovery, extraction, normalization, deduplication, verification, monitoring, rankings and IELTS refresh. Prefer per-source cursors and hashes, capped retries and atomic batch writes. A failed run should leave the prior verified catalog intact. Schedule only after permission review and quota controls. See [free-tier budget](FREE_TIER_BUDGET.md) and [tests](TESTING.md).
