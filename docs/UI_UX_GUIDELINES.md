# GradMeridian interface guidelines

GradMeridian is an academic intelligence tool: readable, compact and practical, not a generic dashboard. The globe mark uses a meridian and an equator. Keep the brand name visible next to it.

Use the semantic tokens in `src/app/globals.css`. Light mode uses cool paper, white surfaces and slate text. Dark mode uses graphite surfaces and light slate text. Indigo marks important actions and selection in both themes. Status badges keep textual labels and distinct semantic colors. DM Sans serves headings, controls and body text. The bundled variable font is served through Next.js. See the [v2 design record](REDESIGN_V2.md). The Content Security Policy forbids inline styles, so style with classes.

## Listings

- A row answers "can I apply, by when, what does it pay" before it is opened: status, deadline in Asia/Dhaka, funding, tuition coverage, living support, Bangladeshi eligibility, application fee and verification date. Longer text goes in the row's disclosure.
- Unknown is shown as "Not verified" or "Not researched yet". It is never zero, free or confirmed.
- Keep the twelve-month deadline strip in a disclosure near the scholarship filters and results. Open it when a deadline month is selected. Keep desktop filters beside the results and put them in the mobile filter sheet. Leave material restrictions visible in the compact row. Use ruled rows and tabular numerals for dates and financial values.

## Overview and long pages

- The overview leads with search and quick entry. It shows recently verified opportunities for new visitors and saved activity and profile-based possibilities for the authenticated owner. Personal blocks are client-only and read browser storage after mounting. An empty browser gets starting actions, never zero counts.
- Catalogue rows reuse the scholarship row: title, place, short facts, notes, verification date. Counts of nothing read "None listed here". A ranking appears only as a recorded provider and edition.
- Filtered lists show a result count, one removable chip per filter and an empty state with a way back.
- Long lists show the first few items and a "Show all" button (`ShowMore`). Long forms use disclosure sections whose closed fields still submit, and an invalid field opens its section.
- Removing a small item (task, session, recording) offers Undo. Deleting a whole application or clearing data asks first.
- Add a loading state with Suspense or a `loading` file only where the route cannot return "not found", so missing records keep their 404 status.

## Navigation and interaction

- Keep Study Abroad and IELTS Academy in the masthead. The chosen module controls the horizontal route index. On compact screens, use the bottom dock for frequent routes and expose the full route groups through a keyboard-operable disclosure.
- Links that stand on their own are at least 44px tall on touch and narrow screens. Links inside a sentence follow the text.
- The compact menu is grouped like the sidebar. Workspace tabs use chips with `aria-current`.
- Use the shadcn-derived Button for actions, links for navigation and labeled native inputs for filters. Preserve 44px controls and visible focus indicators. Form filters use URL query parameters so the results can be shared.
- Respect the system color preference by default. The header control stores an explicit choice on that device. Keep the light and dark layouts equivalent.
- Award details pair breadcrumbs and the dossier heading with an application summary. A section index follows the summary and leads into the evidence. Search results are separate rows. Ctrl or Command K opens the jump list. Use Lucide for functional icons with adjacent text or accessible names.

## Verified data and states

- Display dates and source links with the records they support. Unknown fields display “Not verified” alongside any recorded caveats. Treat dated application cycles as historical when their closing dates pass.
- Visa outcome tables keep nationality, permit category and period explicit; show observed counts, the rate formula and denominator/sample size only when official counts match. Identify unavailable breakdowns rather than showing zero, flag small samples and reliability notes, and never frame an administrative rate as a personal probability. Keep wide tables keyboard-accessible and horizontally scrollable on narrow screens; use classes rather than inline styles under the CSP.
- Show empty results with a recovery action. Use an accessible loading status, a retry for rendering errors and a return link for missing pages.
- Explain unavailable Phase 1 features where users would expect to use them. The public catalogue includes all available verified destinations. Country exclusions are optional browser-local preferences and apply only to My Matches.
