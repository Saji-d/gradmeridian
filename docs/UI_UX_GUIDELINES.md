# GradMeridian interface guidelines

GradMeridian is an academic intelligence tool: readable, compact and practical, not a generic dashboard. The globe mark uses a meridian and an equator. Keep the brand name visible next to it.

Use the semantic tokens in `src/app/globals.css`. Light mode is cool paper with navy text and one cobalt accent. Dark mode is deep navy with a periwinkle accent. Green, amber and grey carry application status only. Body text is Atkinson Hyperlegible Next and headings are Bricolage Grotesque, both self-hosted by Next.js at build time. The Content Security Policy forbids inline styles, so style with classes.

## Listings

- A row answers "can I apply, by when, what does it pay" before it is opened: status, deadline in Asia/Dhaka, funding, tuition coverage, living support, Bangladeshi eligibility, application fee and verification date. Longer text goes in the row's disclosure.
- Unknown is shown as "Not verified" or "Not researched yet". It is never zero, free or confirmed.
- The signature element is the twelve-month deadline strip. Keep other decoration quiet.

## Overview and long pages

- The overview shows what is due next. Personal blocks are client-only and read browser storage after mounting. An empty browser gets starting actions, never zero counts.
- Catalogue rows reuse the scholarship row: title, place, short facts, notes, verification date. Counts of nothing read "None listed here". A ranking appears only as a recorded provider and edition.
- Filtered lists show a result count, one removable chip per filter and an empty state with a way back.
- Long lists show the first few items and a "Show all" button (`ShowMore`). Long forms use disclosure sections whose closed fields still submit, and an invalid field opens its section.
- Removing a small item (task, session, recording) offers Undo. Deleting a whole application or clearing data asks first.
- Add a loading state with Suspense or a `loading` file only where the route cannot return "not found", so missing records keep their 404 status.

## Navigation and interaction

- Keep Study Abroad and IELTS Academy in a shared header. The chosen module controls the sidebar. On compact screens, expose contextual links through a keyboard-operable disclosure.
- Links that stand on their own are at least 44px tall on touch and narrow screens. Links inside a sentence follow the text.
- The compact menu is grouped like the sidebar. Workspace tabs use chips with `aria-current`.
- Use the shadcn-derived Button for actions, links for navigation and labeled native inputs for filters. Preserve 44px controls and visible focus indicators. Form filters use URL query parameters so the results can be shared.
- Respect the system color preference by default. The header control stores an explicit choice on that device. Keep the light and dark layouts equivalent.
- Details use a reading column with breadcrumbs and a summary that stays in view: beside the text on wide screens, at the bottom on narrow ones. Search results are separate rows. Ctrl or Command K opens the jump list. Use Lucide for functional icons with adjacent text or accessible names.

## Verified data and states

- Display dates and source links with the records they support. Unknown fields display “Not verified” alongside any recorded caveats. Treat dated application cycles as historical when their closing dates pass.
- Visa outcome tables keep nationality, permit category and period explicit; show observed counts, the rate formula and denominator/sample size only when official counts match. Identify unavailable breakdowns rather than showing zero, flag small samples and reliability notes, and never frame an administrative rate as a personal probability. Keep wide tables keyboard-accessible and horizontally scrollable on narrow screens; use classes rather than inline styles under the CSP.
- Show empty results with a recovery action. Use an accessible loading status, a retry for rendering errors and a return link for missing pages.
- Explain unavailable Phase 1 features where users would expect to use them. The public catalogue includes all available verified destinations. Country exclusions are optional browser-local preferences and apply only to My Matches.
