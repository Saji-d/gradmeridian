# Worker architecture

`python3 -m workers --source erasmus-plus` validates the registry and seeds and prints an offline fetch plan. `python3 -m workers.sync --dry-run --source erasmus-plus` performs a real bounded probe and writes a local review report. The dry run preserves the existing checkpoint and refresh cadence. Omit `--dry-run` to persist worker state in `.worker-state/checkpoint.json`. Both modes write only worker metadata and reports. Reviewers can mark a local queue item reviewed with `python3 -m workers.sync --resolve FINGERPRINT` using the fingerprint in the report. That command makes no requests.

```mermaid
flowchart TD
    A[Curated registry and reviewed links] --> B{Exact approval and due}
    B -->|Missing approval| Q[Manual review]
    B -->|Due| C[Deadline-supervised HTTPS subprocess]
    C --> D{Current robots and reviewed terms}
    D -->|Unavailable or changed| Q
    D -->|Allowed| E[Conditional target GET]
    E --> F[Hash and source adapter]
    F --> G[Validate scope and flag possible duplicates]
    G --> H[Checkpoint, health and review report]
    Q --> H
```

The approval list names the exact target, terms URL, reviewed terms SHA-256 and adapter. Each due probe fetches robots policies on both hosts, checks rules and requested pacing, then confirms the policy fingerprint before fetching content. Reported evidence includes HTTP status, allow decision and policy hashes when available. A terms fingerprint change requires a human re-review, including when only page markup changed. Approval changes invalidate cached validators.

HTTPS egress in the worker is limited to the approved target, terms and the corresponding robots URLs. The transport rejects redirects, non-global or mixed DNS answers, IP literals, alternate HTTPS ports, nonmatching TLS certificates, unexpected media types and encoded or oversized response bodies. It uses direct pinned TLS connections without environment proxies. The application-level allowlist covers HTTP destinations. The operating system supplies DNS and trust roots. A parent process enforces a 24-second wall-clock timeout on each network child and kills it on expiry, including during DNS and response headers.

The worker runs serially with up to two probes and a 60-second network work budget per invocation. Each probe gets eight total requests, at least one second between request starts and up to two retries for transient network or server failures, with two- and four-second backoff. Policy restrictions and throttle responses defer the target, with later attempts honoring Retry-After. Checkpoints retain last success across transient failures and advance only after a successful fetch and adapter check or a supported unchanged response.

A lock prevents overlapping local state writes. Each source update is atomically checkpointed. The state retains twelve runs and up to 150 review entries. Repeated evidence uses the same fingerprint, and a full queue surfaces new items in the current report. The scheduled workflow restores the previous checkpoint through the Actions cache. Cache eviction resets cadence and history until the next run builds a fresh baseline. Review artifacts contain structured evidence and hashes. The workflow never stores page bodies.

Programme and IELTS workers compare the known links against exact permissions. They use GET status and body hash when a link-only approval exists. The current registry clears none of those links, so those items go directly to manual review. Rankings remain link-only in the catalog. The private database migration supplies review and run tables for a later owner-approved integration. The admin route remains unavailable.

See [Phase 4 review](PHASE4_REVIEW.md), [pipeline](DATA_COLLECTION_PIPELINE.md) and [free-tier budget](FREE_TIER_BUDGET.md).
