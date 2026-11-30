# UX redesign checkpoint

## Route inventory and audit

| Routes | Friction to address |
| --- | --- |
| `/` (guest and owner) | Search, catalogue charts, decisions and deadlines compete. Owner tasks should appear before catalogue analytics. The shared header and mobile dock need clear module and location cues. |
| `/scholarships`, `/scholarships?prepare=2028`, `/scholarships/family-shortlist`, `/scholarships/[slug]`, `/compare` | Repeated facts, source dates and fee labels flatten the list. Keep eligibility, funding gaps, spouse limits and dates in view. Catalogue, shortlist and comparison need different layouts. |
| `/universities`, `/universities/[slug]`, `/programs`, `/programs/[slug]`, `/disciplines`, `/countries`, `/countries/[slug]` | Long registers and similar fact grids obscure how to move from destination to institution and programme. Show decision facts first and disclose rankings, methodology and sources on request. |
| `/my-matches`, `/profile`, `/settings`, `/owner` | Long forms and multiple status messages make the path from entering details to reviewing a match hard to scan. Keep academic, funding and immigration uncertainty separate. Cover guest, sign-in, offline and sync errors. |
| `/family`, `/family/preparation`, `/planner` | Guidance and budget assumptions compete with restrictions and shortfalls. Preserve the immigration warnings, evidence, original currencies and rate dates. |
| `/applications`, `/applications/[id]`, `/documents`, `/calendar`, `/bookmarks`, `/notifications` | Checklists, supervisor follow-ups, award updates and application milestones need distinct views and concrete next actions. Verify empty, missing-record and signed-out behavior. |
| `/ielts`, `/ielts/pathway`, `/ielts/listening`, `/ielts/reading`, `/ielts/writing`, `/ielts/speaking` | Practice entry points are buried next to reference text. Make the timed task and next lesson easy to find. Keep question guidance and verification expandable. |
| `/ielts/mock-tests`, `/ielts/mock-tests/[skill]` (Listening and Reading), `/ielts/study-plan`, `/ielts/progress` | Keep timing, task navigation and results prominent. Progress should reflect existing records and avoid implied scores for empty records. |
| `/ielts/resources`, `/ielts/ai-tools`, `/ielts/vocabulary`, `/ielts/grammar`, `/ielts/pronunciation` | Libraries repeat access and provider data. Keep costs and registration conditions visible and make study content easy to resume. |
| `/admin` and `/admin/{sources,workers,review,resources,usage}`, unknown URLs | Current administration placeholders and 404 screens need plain recovery links. No new administration features. |
| Shared patterns | Review search palette, mobile menus, filters, disclosures, forms, dialogs and route loading, empty and error states as a system. |
| `/search-index`, `/api/currency-rates` | Data endpoints supporting search and finance. Preserve their contracts. |

This inventory follows the filesystem routes, the catch-all page, and the navigation registry. The critique combines source review across route families and rendered baseline review of the four checkpoint surfaces.

## Design direction

- Study Abroad uses blue spruce for primary actions and a pale mineral surface for the search panel. IELTS uses plum and lavender to mark a different activity with the same controls. Both themes keep separate warning and status colors.
- Source Serif 4 gives page titles a distinct voice. DM Sans handles labels, forms and figures. Both font files already ship with the project.
- The dashboard pairs search and personal work with an upcoming-deadline rail. The scholarship explorer keeps common filters one click away and groups each record around funding, access and cost. The award dossier uses a section rail and puts deadlines and household uncertainty in the summary.
- IELTS puts genuine next practice beside four skill entry points. Format, band labels and sources remain available below. Keep this same hierarchy at narrow widths.
- The reference uses a compact header and a localized theme reveal. Use the native View Transition API with a short reveal from the GradMeridian theme button, plus immediate changes for reduced motion and unsupported browsers.

## Round 2 refinement (owner feedback, not yet approved)

- One sans family (DM Sans); Source Serif removed. Neutral paper and charcoal surfaces; teal and purple only as accents.
- Dashboard: 2028 planning timeline (a guide, not published dates), milestones from saved records, shortcut grid, deadline tiles, column chart.
- Explorer: three headline figures, access chips, one-line restriction flags with full text under Details & sources, card or list view.
- Award detail: overview tiles and tabbed sections. IELTS: pathway journey, daily goal from logged minutes, per-skill activity, tool tiles.
- Theme: circular reveal from the toggle, 600 ms, matching the reference's timing; skipped for reduced motion and unsupported browsers.

## Round 3: site-wide enrichment (awaiting owner review)

- Page header art by route; country artwork on countries, award details, guides and the dashboard.
- Spouse page answer grid; guides as step journeys; application pipeline, document progress, month view; planner cost/funding bars.
- IELTS pathway as a stage path; collapsible test guidance. References: `DESIGN_REFERENCES.md`.

## Round 4

- Destination cards and banners use Wikimedia Commons photographs. The photo credits page records the source, author and licence for each image.
- The wider desktop layout keeps rows in view. Pill-shaped tabs and buttons use Plus Jakarta Sans.
- Tabs and buttons play short synthesized sounds. The header mute control remembers the preference.
