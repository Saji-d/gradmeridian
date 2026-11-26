# Improvement roadmap

Phases A to F come from the improvement specification. The owner added requirements on 2026-11-26 (see [AGENTS.md](../AGENTS.md#owner-requirements)); they are placed below. Sizes are relative, not time or cost commitments. $0 constraint throughout. One owner account only; no other accounts.

| Phase | State | Size | Scope and exit focus |
|---|---|---:|---|
| **A: audit and critical fixes** | Done | M | Audit, confirmed fixes, owner sign-in and private profile. |
| **B: design and listings** | Deployed 2026-11-26 | L | Design system, navigation, scholarship, university and programme listings, overview, resource filters and shorter pages. |
| **E1: owner data everywhere** | Deployed 2026-11-26 | M | Store bookmarks, applications, documents, IELTS plans and progress in Supabase under the owner's row-level policies. Import existing browser data once, with approval, and never delete it before the server copy is verified. Sign-out clears the device. Guests keep browser storage. |
| **C1: spouse, visa and cost evidence** | Spouse and visa evidence deployed 2026-11-26 | L | Eighteen destinations have source-linked dependant eligibility, joint-application timing, spouse work rights, proof of funds, fees, processing information, insurance, accommodation, family allowances and approval statistics. Record unavailability; keep immigration separate from academic eligibility and award funding. Couple living-cost estimates are not built. |
| **E2: eligibility** | Planned (phase 6 below) | L | Source-backed rules for every award, government, fully funded, Swedish and Finnish first, then CSE and Information Systems programmes. Personal status on listing rows. Temporary manual check for guests. |
| **E3: money** | Implemented | M | Server-cached Treasury rates with a dated repository fallback. Two browser-local plans compare evidence-backed application and visa fees, remaining tuition, two-person travel, housing, living and insurance with stipend and confirmed family support. Proof of funds is separate. Unknown costs stay editable and keep the total incomplete; no two-person budget filter until destination cost evidence supports one. No database or sync changes. |
| **C2: data expansion** | Funding and application-fee slice deployed 2026-11-27; remaining expansion planned | L | Application fees and funding details, with evidence-backed no-fee and tuition filters; Bangladesh visa statistics; scholarship expansion and automated discovery; rankings and programmes, only where reuse is permitted. The funding slice uses a separate bundled evidence catalogue, never a Supabase import or migration. |
| **D: IELTS learning** | Planned (phase 7 below) | L | Learning paths, resources, mock tests, diagnostics. |
| **F: hardening** | Continuous | M | Regression, security, accessibility, performance, data integrity and free-tier measurement before releases. |

## Owner-approved next-phase order

The spouse and visa phase and the application-fee/funding slice are deployed. The remaining phases are, in order:

1. BDT conversion and two-person planning.
2. Bangladesh visa statistics.
3. Scholarship expansion and automated discovery.
4. Rankings and programmes.
5. Eligibility matching.
6. IELTS.

## Filters that wait for data

Spouse-friendly destination, spouse work rights, maximum application fee, personal eligibility and two-person budget filters are added only when the data behind them exists (C1, E2, E3). A strict no-application-fee filter uses confirmed university and scholarship-stage evidence only; a cross-currency maximum-fee filter is omitted. A filter must never treat unknown as yes, free or zero.

## Decision gates

- The owner approves each phase and each merge to production.
- No automated source access without permission and robots checks.
- No large import or migration without a clean baseline and targeted validation.
- This roadmap is not evidence that a phase is complete.

See [data sources](DATA_SOURCES.md) and the [product audit](PRODUCT_AUDIT.md).
