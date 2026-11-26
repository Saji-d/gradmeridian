# Improvement roadmap

This roadmap sequences the audited Improvement Spec phases A–F. Priorities reflect impact for the owner in Bangladesh and the findings in the [product audit](PRODUCT_AUDIT.md); estimates are relative engineering/research sizes, not time or cost commitments. All work remains subject to the $0 constraint. The product remains account-free; no sign-up or account feature is planned.

| Phase | Priority | Relative size | Scope and exit focus |
|---|---|---:|---|
| **A — Audit and critical fixes** | P0 | M | Consolidate the repository, live, security, data, worker and free-tier findings; address confirmed critical/high-impact correctness issues; run regression and data checks; obtain owner approval for the hosted sign-up setting. Audit consolidation is documented in [Product Audit](PRODUCT_AUDIT.md); fixes are being handled separately and are not claimed here. |
| **B — UI/UX enhancement** | P1 | L | Refine the design system, navigation and owner-focused dashboard; improve scholarship and university cards/details, mobile layout and resource filtering; verify visual quality and accessibility. Prioritize visible confirmed issues and reduce long-page friction. |
| **C — Data expansion** | P1 | L | Expand Sweden and Finland first, then Germany, Italy, Japan, South Korea and other priority destinations; improve source registry, programme-specific calls, scholarship completeness, university and master’s programme coverage. Do not import candidate facts until official evidence, cycle status, licensing/access conditions and unknowns are reviewed. |
| **D — IELTS learning expansion** | P2 | L | Develop structured learning paths, verified individual resources, more mock tests and original exercises, diagnostic assessment, richer practice workspaces, vocabulary revision and study planning. |
| **E — Personalization and integration** | P2 | L | Improve local profile handling and eligibility explanations, connect IELTS qualifications to scholarship requirements, link catalogue items to the application workspace, and improve funding comparison. Keep visitor data local; optional secure synchronization is out of scope unless the owner explicitly changes the no-accounts decision. |
| **F — Production hardening** | P0 | M–L | Run comprehensive regression, security, accessibility, performance and data-integrity checks; measure free-tier use from authorized dashboards; resolve deployment risks and verify safe production release. No deploy is authorized by this roadmap. |

## Recommended sequencing

1. Finish Phase A critical correctness work and resolve the hosted sign-up decision before broadening exposure or data.
2. Deliver focused Phase B usability work for browsing on mobile and desktop.
3. Perform Phase C research in small verified batches, starting with the Nordic candidates and source-access review; preserve unknown values instead of inferring them.
4. Expand IELTS capabilities in Phase D, then connect the local learning and application experiences in Phase E.
5. Apply Phase F gates continuously and before any production release; verify current free-tier usage rather than relying on estimates.

## Constraints and decision gates

- $0 spend; no paid services or unapproved hosted changes.
- No accounts, sign-ups or authentication-dependent product scope. Hosted sign-ups were found enabled with zero users; disabling awaits owner approval.
- Do not add automated source access until permission/robots constraints and individual source approvals are checked.
- Treat provider rankings as unlicensed for redistribution unless current permission is verified.
- No large import, redesign, migration or deployment should precede a clean baseline and targeted validation.
- This roadmap is an ordered proposal, not evidence that phases are complete or approved for execution.

See [Data Sources](DATA_SOURCES.md) for source handling and [Product Audit](PRODUCT_AUDIT.md) for findings and evidence.
