# Eligibility matching design

Phase 5 evaluates explicit official requirements against the owner’s saved profile or a visitor profile in the browser. Each rule carries the scholarship cycle, source URL, verified date, expected input and an explanation. Retain original grading scales and any verified provider conversion rules. Missing evidence, incompatible grading scales or unverified equivalence require human verification.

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

The rulebook covers selected conditions for 26 of the 29 catalogue awards as of 2026-11-27. It starts with Swedish and Finnish university awards, DAAD EPOS, MAECI and selected government and full-funding routes. Each rule records an official source, its cycle and the eligibility review date. The evaluator also requires the catalogue cycle and the catalogue review date bound to the rule, and expires rule evidence after 366 days. For Bangladesh-specific routes, a neutral citizenship check appears until the visitor identifies as Bangladeshi. Matching citizenship enables route-specific rules. A separate full-call verification item remains for every applicable award.

| Coverage | Awards |
| --- | --- |
| Selected rules available | KTH, Uppsala, Lund, Linköping, Aalto, Helsinki, Tampere, SI Global Professionals, SI Pioneering Women in STEM, France Excellence Eiffel, Cambridge Trust, DAAD EPOS, MAECI, Chevening Bangladesh, Türkiye Scholarships, Maastricht, Commonwealth Master’s, Global Korea Bangladesh, Stipendium Hungaricum Bangladesh, ETH ESOP, KAUST, Gates Cambridge, Australia Awards Bangladesh, UBC Mastercard Foundation Scholars, MBZUAI and MEXT Bangladesh |
| Needs verification | Erasmus Mundus, Oxford Clarendon and Government of Ireland International Education Scholarship |

The SI calls were readable on 2026-11-27: the Global Professionals call lists 34 eligible countries and the Pioneering Women in STEM call lists 10. Eiffel is limited to foreign students and requires a French institution to submit the application. Gates Cambridge uses a separate US round. The Cambridge Trust studentship requires international fee status and excludes applicants who hold or are about to complete a master’s or PhD. UBC’s browser-verification page, MBZUAI’s firewall page and the Bangladesh embassy page for MEXT were re-read through a browser-based scraper using the locally installed Chrome. UBC confirms African-country citizenship or refugee status and birth in 1990 or after; MBZUAI confirms a 3.0 or 3.5 minimum depending on programme, so higher values stay unresolved. The MEXT page and linked 2027 research-student guidelines confirm Bangladeshi citizenship, a standard 2 April 1992 cutoff and a same-or-related field; only limited age exceptions are allowed. Erasmus Mundus and Oxford Clarendon have no single catalogue cycle, and Ireland’s 2027 call is still pending. The rules for Lund and Aalto use standing tuition-fee eligibility guidance scoped to the recorded autumn intake; applicants should confirm the chosen programme’s terms.

The scholarship listing reads saved profiles after hydration and shows personal status on each result. Owner profile data is loaded through the existing authenticated session. An anonymous response contains public catalogue data only. Visitors without a saved profile can check the visible results from a temporary form. The answers and results stay in this page’s memory, with a clear action. The app makes no database or Supabase changes for this feature.

DAAD counts distinct, applicant-confirmed full months of related professional work after the first degree and before the entered application date, capped at today. Lower totals leave the published requirement unresolved because partial months and course-specific evidence need review. The Australia Awards preference uses a self-reported total of relevant, consistent full-time work with overlapping months excluded by the applicant. Free-text employment history is never summed. Fee status is entered per relevant award for the chosen programme. A conflict between fee statuses requires verification.

Completeness counts resolved applicable mandatory checks, including failures, out of the checks displayed. Pending and unknown checks count as unresolved. An explicitly inapplicable condition leaves the denominator. Each applicable award also has a full-call verification item until comprehensive structured coverage is available.

Alignment uses only documented optional factors with explicit app weights. The Australia Awards rule has one combined factor at weight 1 for prior-study relevance and five years of relevant, consistent full-time work. The score is the percentage of applicable factor weight met and appears only when every applicable factor has a definite result. The percentage describes the displayed factors and conveys no outcome probability.

Nationality starts blank and every destination list starts empty. Country exclusions affect My Matches only. Relevant-field sorting uses the published labels with case-insensitive matching and recognizes CSE as a computer science preference. Use Information Systems as a separate preference. Field relevance does not resolve programme admission or scholarship eligibility. The recent sort uses the catalogue review dates. Publication order provides no tie-break advantage. Equal values sort by award name and slug.
