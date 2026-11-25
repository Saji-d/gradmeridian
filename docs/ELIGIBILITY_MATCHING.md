# Eligibility matching design

Phase 5 evaluates explicit official requirements against a browser-local visitor profile. Each rule carries the scholarship cycle, source URL, verified date, expected input and an explanation. Retain original grading scales and any verified provider conversion rules. Missing evidence, incompatible grading scales or unverified equivalence require human verification.

```mermaid
flowchart TD
    A[Public cycle rules and browser-local profile] --> B[Evaluate each mandatory condition]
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

Tests cover missing inputs, nationality scope, stale cycles, range boundaries and mandatory failures with strong optional alignment. The local tests exercise each state with fictional profiles. See [security and privacy](SECURITY_AND_PRIVACY.md).

## Current coverage

The rulebook covers selected criteria from the 2027 Japan embassy research-student call and 2027 Australia Awards Bangladesh call. Each rule requires the catalog record's exact cycle and evidence review date and expires after 366 days without review. For Bangladesh-specific catalogue routes, a neutral citizenship check appears until the visitor identifies as Bangladeshi. Only matching citizenship enables route-specific criteria, deadlines, documents and optional alignment. Current coverage is partial, so unresolved requirements and the full official call remain visible for applicable routes. The app keeps closure status separate from qualifications. [MEXT embassy call](https://www.bd.emb-japan.go.jp/itpr_ja/00_000706.html), [Australia Awards 2027 intake profile](https://www.dfat.gov.au/sites/default/files/australia-awards-bangladesh-information-for-intake.pdf)

Completeness counts resolved applicable mandatory checks, including failures, out of the checks displayed. Pending and unknown checks count as unresolved. An explicitly inapplicable condition leaves the denominator. Each applicable award also has a full-call verification item until comprehensive structured coverage is available.

Alignment uses only documented optional factors with explicit app weights. The Australia Awards rule has one combined factor at weight 1 for prior-study relevance and five years of relevant, consistent full-time work. The score is the percentage of applicable factor weight met and appears only when every applicable factor has a definite result. The percentage describes the displayed factors and conveys no outcome probability.

Nationality starts blank and every destination list starts empty. Country exclusions affect My Matches only. Relevant-field sorting uses exact case-insensitive matches to the published labels. The recent sort uses the catalogue review dates. Publication order provides no tie-break advantage. Equal values sort by award name and slug.
