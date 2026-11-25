# GradMeridian interface guidelines

GradMeridian uses an atlas-inspired academic identity. The globe mark uses a meridian, an equator and a small brass axis. Use the original SVG for the favicon and wordmark lockup. Keep the brand name visible next to the mark in navigation.

Use the semantic tokens in `src/app/globals.css`. The light palette pairs an off-white reading surface with deep evergreen actions. The dark palette uses a forest background and lighter evergreen foregrounds. Use Georgia for page and section titles, and the system sans-serif for navigation, form labels, metadata and body copy. Use brass for map accents.

## Navigation and interaction

- Keep Study Abroad and IELTS Academy in a shared header. The chosen module controls the sidebar. On compact screens, expose contextual links through a keyboard-operable disclosure.
- Use the shadcn-derived Button for actions, links for navigation and labeled native inputs for filters. Preserve 44px controls and visible focus indicators. Form filters use URL query parameters so the results can be shared.
- Respect the system color preference by default. The header control stores an explicit choice on that device. Keep the light and dark layouts equivalent.
- Use a single reading column for details, a divided list for search results and a two-column catalogue and deadlines section on wide screens. Use Lucide for functional icons with adjacent text or accessible names.

## Verified data and states

- Display dates and source links with the records they support. Unknown fields display “Not verified” alongside any recorded caveats. Treat dated application cycles as historical when their closing dates pass.
- Show empty results with a recovery action. Use an accessible loading status, a retry for rendering errors and a return link for missing pages.
- Explain unavailable Phase 1 features where users would expect to use them. The public catalogue includes all available verified destinations. Country exclusions are optional browser-local preferences and apply only to My Matches.
