# Improvement roadmap

Phases A to F come from the improvement specification. The owner added requirements on 2026-11-26 (see [AGENTS.md](../AGENTS.md#owner-requirements)); they are placed below. Sizes are relative, not time or cost commitments. $0 constraint throughout. One owner account only; no other accounts.

| Phase | State | Size | Scope and exit focus |
|---|---|---:|---|
| **A: audit and critical fixes** | Done | M | Audit, confirmed fixes, owner sign-in and private profile. |
| **B: design and listings** | Built; second part awaiting merge | L | Design system, navigation, scholarship, university and programme listings, overview, resource filters and shorter pages. |
| **E1: owner data everywhere** | Built; awaiting migration and merge | M | Store bookmarks, applications, documents, IELTS plans and progress in Supabase under the owner's row-level policies. Import existing browser data once, with approval, and never delete it before the server copy is verified. Sign-out clears the device. Guests keep browser storage. |
| **E2: eligibility** | Planned | L | Source-backed rules for every award, government, fully funded, Swedish and Finnish first, then CSE and Information Systems programmes. Personal status on listing rows. Temporary manual check for guests. |
| **C1: spouse, visa and cost evidence** | Spouse and visa evidence built; awaiting merge | L | Eighteen destinations have source-linked dependant eligibility, joint-application timing, spouse work rights, proof of funds, fees, processing information, insurance, accommodation, family allowances and approval statistics. Record unavailability; keep immigration separate from academic eligibility and award funding. Couple living-cost estimates are not built. |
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
