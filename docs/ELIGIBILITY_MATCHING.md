# Eligibility matching design

Phase 5 will evaluate explicit official requirements against an owner-provided profile. Each rule carries the scholarship cycle, source URL, verified date, expected input and an explanation. Retain original grading scales and any verified provider conversion rules. Missing evidence, incompatible grading scales or unverified equivalence require human verification.

```mermaid
flowchart TD
    A[Cycle rules and trusted owner inputs] --> B[Evaluate each mandatory condition]
    B --> C{Any condition failed}
    C -->|Yes| D[Show failed mandatory condition]
    C -->|No| E{Required evidence unresolved}
    E -->|Yes| F[Show verification required]
    E -->|No| G[Show evaluated rules satisfied]
    A --> H[Evaluate documented optional factors]
    H --> I{Sufficient evidence and known weights}
    I -->|Yes| J[Explain profile alignment and inputs]
    I -->|No| K[Show alignment unavailable]
```

Each condition yields satisfied, not satisfied, unknown, pending or not applicable. A mandatory failure stays visible regardless of alignment. Report mandatory outcomes, documented alignment, data completeness and qualification gaps separately. Alignment represents weighted fit against disclosed factors. It carries no claim about probability of admission.

Design tests cover missing inputs, alternate documented pathways, stale cycles, range boundaries, contradictory evidence and mandatory failures with strong optional alignment. Phase 1 contains no engine, scoring defaults, real profile or matching output. See [security and privacy](SECURITY_AND_PRIVACY.md).
