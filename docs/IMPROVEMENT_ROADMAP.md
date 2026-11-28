# Improvement roadmap

Phases A to F come from the improvement specification. The owner added requirements on 2026-11-26 (see [AGENTS.md](../AGENTS.md#owner-requirements)); they are placed below. Sizes are relative, not time or cost commitments. $0 constraint throughout. One owner account only; no other accounts.

| Phase | State | Size | Scope and exit focus |
|---|---|---:|---|
| **A: audit and critical fixes** | Done | M | Audit, confirmed fixes, owner sign-in and private profile. |
| **B: design and listings** | Deployed 2026-11-26 | L | Design system, navigation, scholarship, university and programme listings, overview, resource filters and shorter pages. |
| **E1: owner data everywhere** | Deployed 2026-11-26 | M | Store bookmarks, applications, documents, IELTS plans and progress in Supabase under the owner's row-level policies. Import existing browser data once, with approval, and never delete it before the server copy is verified. Sign-out clears the device. Guests keep browser storage. |
| **C1: spouse, visa and cost evidence** | Spouse and visa evidence deployed 2026-11-26 | L | Eighteen destinations have source-linked dependant eligibility, joint-application timing, spouse work rights, proof of funds, fees, processing information, insurance, accommodation, family allowances and approval statistics. Record unavailability; keep immigration separate from academic eligibility and award funding. Initial couple living-cost evidence is available in E3. |
| **E2: eligibility** | Implemented with partial rule coverage | L | Cycle-bound rules for 25 of 29 awards, personal status on scholarship rows, and a temporary guest check. Programme-specific eligibility and four additional award calls still need source review. |
| **E3: money** | Implemented | M | Server-cached Frankfurter daily blended reference rates with a dated U.S. Treasury repository fallback. Two plans (synced to the owner's account when signed in; browser-local for visitors) compare evidence-backed application and visa fees, remaining tuition, two-person travel, housing, living and insurance with stipend and confirmed family support. Proof of funds is separate. Source-linked couple living costs fill available categories for the destination or selected university. Unknown costs stay editable and keep the total incomplete; no two-person budget filter until destination cost evidence supports one. |
| **C2: data expansion** | Funding evidence and family shortlist implemented; Bangladesh visa statistics deployed | L | Application fees and funding details, with evidence-backed no-fee and tuition filters; sourced Bangladesh student and student-family visa evidence; scholarship expansion and automated discovery; rankings and programmes, only where reuse is permitted. The funding and visa-statistics slices use bundled evidence, never a Supabase import or migration. |
| **D: IELTS learning** | Planned (phase 7 below) | L | Learning paths, resources, mock tests, diagnostics. |
| **F: hardening** | Continuous | M | Regression, security, accessibility, performance, data integrity and free-tier measurement before releases. |

## Owner-approved next-phase order

The spouse and visa phase, application-fee/funding slice, and BDT conversion/two-person planner are deployed. The next phase begins with the owner's additions from 2026-11-27.

- Planner account sync is deployed (PR #14, 2026-11-27) with migration `20261129000000_owner_planner.sql` applied and live sync verified on production; visitors keep browser-local plans.
- Daily BDT uses the keyless [Frankfurter v2 blended API](https://frankfurter.dev/). Its FAQ permits reuse of blended rates, including commercial use, and the API robots file allows access. The planner caches quotes for six hours, dates the set by its oldest quote and warns after four calendar days to allow for weekends. The dated Treasury fallback remains available within its original 180-day limit.
- ExchangeRate-API permits cached conversion but prohibits redistributing data through an API. The CC0 Currency API leaves its upstream fiat sources undisclosed. See [ExchangeRate-API terms](https://www.exchangerate-api.com/terms) and the [Currency API publication script](https://github.com/fawazahmed0/exchange-api/blob/main/currscript.js).
- Editable two-person estimates are implemented for housing, food, local transport, insurance and other living costs. Coverage varies by destination and university. Continue expanding comparable evidence, especially for couple rents and spouse insurance.
- Source-linked fees, tuition coverage, stipends and family support were expanded. Continue researching programme-specific fees, the newest intake terms and unconfirmed dependant benefits.
- The family shortlist shows fully funded master’s awards with documented spouse routes and sourced cost estimates for two. Affordability ranking and personal-fit checks still need comparable household totals and reviewed eligibility rules.
- Continue roadmap work without minor approvals. Codex may assist in later phases. Paid overages remain disabled.

The remaining phases then continue in order.

1. Scholarship expansion and automated discovery.
2. Rankings and programmes.
3. Eligibility matching.
4. IELTS.

## Filters that wait for data

Spouse-friendly destination, spouse work rights, maximum application fee, personal eligibility and two-person budget filters are added only when the data behind them exists (C1, E2, E3). A strict no-application-fee filter uses confirmed university and scholarship-stage evidence only; a cross-currency maximum-fee filter is omitted. A filter must never treat unknown as yes, free or zero.

## Decision gates

- The owner approves each phase and each merge to production.
- No automated source access without permission and robots checks.
- No large import or migration without a clean baseline and targeted validation.
- This roadmap is not evidence that a phase is complete.

See [data sources](DATA_SOURCES.md) and the [product audit](PRODUCT_AUDIT.md).

## Bangladesh preparation and funding leads

- Public Lattu reference review and reuse decision completed on 2026-11-28. Canada, Finland and Germany preparation guides cover application documents, household evidence, spouse routes, work during and after study, and separate permanent-residence pathways. The application checklist includes supporting documents for these steps. [Review and source decisions](LATTU_REVIEW.md)
- Priority-country comparison identified Québec’s PBEEE VM thesis scholarship. Its autumn 2028 call remains pending. Catalogue publication uses the separate rehearsal and backup gates.
