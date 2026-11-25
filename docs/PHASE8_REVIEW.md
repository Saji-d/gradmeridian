# Phase 8 review

A separate adversarial reread covered the catalogue trust boundary, worker limits, scope of publisher evidence, browser storage, download encoders, responsive navigation and keyboard behavior. The same author implemented these changes and performed the review.

## Data and resilience

The bundled Maastricht record uses the university’s 2027/28 award page and preserves both programme admission and scholarship deadlines. The Ireland record shows the pending 2027 call and labels benefits and eligibility sourced from the archived 2026 call. Both sources remain manual review only. [Maastricht University](https://www.maastrichtuniversity.nl/studeren/toelating-inschrijving/financing-your-studies/scholarships/maastricht-university-nl-high), [Higher Education Authority](https://hea.ie/policy/internationalisation/goi-ies/)

Scholarship discovery keeps the reviewed dataset searchable if the configured API is unavailable or returns invalid data. It labels that state. Configuration checks stop a non-publishable credential before a request. Network responses stay schema-validated. Local checks pass with catalogue variables unset and with a loopback API fixture.

## Workers and spend

The quota guard distinguishes missing, current, invalid and stale readings. A high reading suppresses network probes while preserving the report. The default schedule retains bounded approved probes. Manual rows no longer rewrite the checkpoint individually. The paused test processes the catalogue with two saves, at run start and finish, and makes zero outbound attempts. Completed probes still checkpoint immediately. Actual account-level usage is entered by the operator.

## Privacy and accessibility

Application details keep identifiers in browser fragments. Application and profile routes use no-store and noindex headers. Browser workspaces use validated local records and explicit backups. The route tests found no former sign-in or server export endpoints. Keyboard tests cover focus after opening an application, the mobile IELTS menu, and a 320-pixel viewport. The tested text and button token pairs meet 4.5:1 in both themes. This is a targeted review of these flows.

## Verification

Lint, type checking, 27 unit tests, dependency audit, 22 Python tests and the Docker migration checks passed. Both isolated production builds passed with unset catalogue variables and with the loopback API configured. A second loopback test stopped the fixture and confirmed the search result and snapshot notice. All 23 Chromium browser tests passed. Ten workflow, mobile and accessibility checks also passed in Firefox.
