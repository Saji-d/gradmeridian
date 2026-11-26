# Improvement roadmap

Phases A to F come from the improvement specification. The owner added requirements on 2026-11-26 (see [AGENTS.md](../AGENTS.md#owner-requirements)); they are placed below. Sizes are relative, not time or cost commitments. $0 constraint throughout. One owner account only; no other accounts.

| Phase | State | Size | Scope and exit focus |
|---|---|---:|---|
| **A: audit and critical fixes** | Done | M | Audit, confirmed fixes, owner sign-in and private profile. |
| **B: design and listings** | In progress | L | B1 design system and B3 scholarship list and detail, with the jump list and breadcrumbs (B2). Next: B4 dashboard, B5 university and programme rows, B6 resource filters and long pages. |
| **E1: owner data everywhere** | Proposed next | M | Store bookmarks, applications, documents, IELTS plans and progress in Supabase under the owner's row-level policies. Import existing browser data once, with approval, and never delete it before the server copy is verified. Sign-out clears the device. Guests keep browser storage. |
| **E2: eligibility** | Planned | L | Source-backed rules for every award, government, fully funded, Swedish and Finnish first, then CSE and Information Systems programmes. Personal status on listing rows. Temporary manual check for guests. |
| **C1: spouse, visa and cost evidence** | Planned | L | Per destination from official sources: dependant eligibility, joint application, degree and duration limits, spouse work rights, proof of funds, fees, processing times for Bangladeshis, insurance, accommodation, family allowances, couple living costs, approval statistics with period, category, nationality and sample size. Record unavailability. |
| **E3: money** | Planned | M | BDT conversion from a free cached source with a manual fallback and dated rates. Compare fees, remaining tuition, two people's travel, housing, living and insurance against stipends and confirmed allowances. Proof of funds shown apart from costs. Spouse suitability in My Matches. |
| **C2: data expansion** | Planned | L | More awards, programmes and universities, rankings only where reuse is permitted, application fees and refundability. |
| **D: IELTS learning** | Planned | L | Learning paths, resources, mock tests, diagnostics. |
| **F: hardening** | Continuous | M | Regression, security, accessibility, performance, data integrity and free-tier measurement before releases. |

## Filters that wait for data

Spouse-friendly destination, spouse work rights, free application, maximum application fee, personal eligibility and two-person budget filters are added only when the data behind them exists (C1, E2, E3). A filter must never treat unknown as yes, free or zero.

## Decision gates

- The owner approves each phase and each merge to production.
- No automated source access without permission and robots checks.
- No large import or migration without a clean baseline and targeted validation.
- This roadmap is not evidence that a phase is complete.

See [data sources](DATA_SOURCES.md) and the [product audit](PRODUCT_AUDIT.md).
