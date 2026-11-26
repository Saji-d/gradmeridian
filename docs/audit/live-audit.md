# Live product, UI/UX, accessibility and mobile audit

Date: 2026-11-26. Target: https://gradmeridian.vercel.app (production). Source references are to branch `improve-a`, which may differ from the deployed commit.

## Method and limits

- Playwright 1.65 driving installed Chrome. 34 routes at 390, 768, 1024, 1440 and 1920 px in light and dark; 128 internal pages crawled; axe-core 4.14.1 (WCAG 2.0 to 2.2 A/AA and best practice) on crawled pages and at 390/1440 in both themes.
- Features driven with fictional data in throwaway browser profiles. Microphone tested with Chrome's fake media device, plus a simulated permission denial.
- 273 external links requested once each; failures rechecked in a real browser.
- Screenshots were visually reviewed by sampling, not all 340 route/width/theme combinations.
- Not tested: real screen readers, Safari, Firefox, physical phones, real microphone, speech playback (headless Chrome had no local voice, so only the fallback message was seen), server outage and error boundary.
- The site has no accounts by owner decision (2026-11-26), so there is no authenticated surface. Nothing here proposes adding one.

## What passed

- All crawled routes returned 200; unknown routes returned 404. No console, page, CSP or request errors apart from the expected 404.
- No axe violations in the scans. No horizontal page overflow in the matrix or in a 320 px spot check. Comparison tables scroll inside their own focusable region.
- Skip link, tab order and visible focus outlines worked on the sampled page.
- Scholarship pagination: 20 results, pages of 8/8/4, 20 unique names, out-of-range page values clamp.
- Bookmarks, three-way compare, bookmark/application/IELTS backup, clear and restore, profile export/clear/import, rejection of invalid files, corrupt and blocked storage messages.
- CSV neutralises a leading `=` and escapes quotes; ICS has escaped text and all-day dates.
- Recording, playback source, persistence after reload, and the permission-denied message. Writing word count and saved draft persistence. Reading answer check and saving to progress. Theme choice persists.

## Confirmed bugs

No critical issue was found.

| ID | Severity | Finding | Reproduction and evidence |
|----|----------|---------|---------------------------|
| B1 | High | "Upcoming deadlines" sort on My Matches puts closed and undated awards first; real dates come last. | Set nationality BD, open `/my-matches`, sort by Upcoming deadlines (1440 and 1024). First 15 cards are "Recorded cycle closed" or "Needs verification"; ESOP (Nov 30, 2026, four days away) is 16th. `src/features/profile/matching.ts:184` uses `"~"` as a last-place sentinel, but `localeCompare` orders it before digits (`node -e '"~".localeCompare("2026-11-30")'` prints `-1`). Screenshot 02. |
| B2 | Medium | The mobile section menu bar stretches into a large blank block on short pages. | `/calendar` at 390x700: the bar is far taller than its 44 px summary (measured 127 to 328 px at 390x844). Also `/applications` (127 to 237) and `/calendar` at 768. Likely cause: `.shell` has `min-height` (`src/app/globals.css:75`) and in the one-column layout its auto rows stretch. Screenshot 01. |
| B3 | Medium | Filter controls keep old values after the filters are cleared, so they contradict the list. | Open `/programs?country=FI&discipline=Cybersecurity`, click "Programs" in the sidebar. URL is `/programs`, 39 rows show, selects still read Finland and Cybersecurity. Same for `/universities` via "Clear filters". Form at `src/components/academic-discovery.tsx:25` has no `key` (the scholarship form does, and resets correctly). Screenshot 03. |
| B4 | Medium | University and programme search is a literal substring match: no diacritic folding, no word reordering, no discipline match. | `/programs?q=cybersecurity` returns 0 although 3 programmes have discipline Cybersecurity; `?q=cyber` finds 2. `/universities?q=Jyvaskyla` and `?q=Lulea` return 0 although both are listed. `/programs?q=aalto+machine` returns 0. Scholarship search does fold (`?q=turkiye` works). `src/lib/academic-discovery.ts:7-27`. Screenshot 07. |
| B5 | Medium | Profile save errors and success messages appear off screen and do not identify the field. | `/profile` at 1024: enter a tuition budget amount without currency, press Save profile. Nothing visible changes; the only message, "Check the format and ranges of your profile fields.", is above the viewport (measured about -950 px for the same case with CGPA above scale at 1440). No `aria-invalid`, focus does not move. "Profile saved." is equally off screen. Application save status is likewise below the viewport (1575 px at 900 high). `src/features/profile/editor.tsx:46,61`. Screenshot 04. WCAG 3.3.1. |
| B6 | Medium | Keyboard focus drops to `<body>` after saving. | Observed after Save application, Save draft (writing), Save profile, Save destinations; `document.activeElement` is BODY. Forms are re-keyed on saved data and remount: `applications/detail.tsx:28`, `ielts/writing.tsx:21`, `profile/editor.tsx:45`. WCAG 2.4.3. |
| B7 | Medium | Overdue incomplete tasks disappear from Reminders, which then says nothing is due. | Add an application with a task due 2026-11-20 and open `/notifications`: "No active applications or tasks are due in this window." Calendar lists such tasks with no overdue marker. `src/features/applications/workspace.tsx:41-42` filters `date >= today`. Screenshot 06. |
| B8 | Medium | Unsaved writing drafts are lost on navigation without warning. | `/ielts/writing`: edit a saved draft, click Reading in the sidebar (no dialog), return: the edit is gone. Switching tasks does warn, so protection is inconsistent. The profile form also leaves without warning. No autosave. |
| B9 | Medium | Broken or unreachable source links shown as sources. | 404 in browser: `cdn.ielts.org/ielts-guides/guide-to-ielts-scores-2025.pdf` (`data/seeds/ielts-resources.json:105`, `/ielts/resources`); `ieltsadvantage.com/.../Complete-A-to-Z-Guide-to-IELTS-Listening.pdf` (`ielts-resources.json:633`, `/ielts/listening`); `sem.admin.ch/.../faq.faq_9.html`, used as Switzerland's student immigration link (`countries.json:217`); `hps.cam.ac.uk/prospective-students/postgraduate/funding` (`scholarships.json:1243`, Gates Cambridge). DNS does not resolve: `studyinsaudi.moe.gov.sa` (Saudi official education link, `countries.json:250`; `getent hosts` empty from this machine). TLS name mismatch in Node: `cs.tsukuba.ac.jp/cs-p-curriculum/index-en/` (`programs.json:334`; browser load aborted; the `www.` host used elsewhere is the likely fix, unverified). |
| B10 | Low | Speaking timer cannot be paused or reset, and keeps counting after recording stops or the topic changes. | Fake device: Record, Stop recording, wait: counter went 117 then 115 seconds. "Next topic" left the countdown running. `src/features/ielts/speaking.tsx:45,111,120`. |
| B11 | Low | Destination settings accept non-existent country codes and silently empty My Matches. | `/settings`, include `ZZ`, Save: "Destination preferences saved." `/my-matches`: "No opportunities match your destination settings." `src/features/profile/profile.ts:5` checks only two letters. Users must know ISO codes; typing "Germany" is rejected. Screenshot 08. |
| B12 | Low | Related programme links have identical names with no university. | `/scholarships/daad-epos`, "Study in this destination": "Computer Science" appears twice. `src/app/scholarships/[slug]/page.tsx:75`. WCAG 2.4.4. Screenshot 09. |
| B13 | Low | Duplicate page titles for programmes. | Eight programme pages are titled "Computer Science \| GradMeridian", two "Cyber Security \| GradMeridian". WCAG 2.4.2. |
| B14 | Low | Copy and formatting errors. | "1 scholarships in the catalogue" on `/countries` (`study-catalog.tsx:47`, screenshot 10); "Masters, Phd" on scholarship pages; filter option "Not eligible on bangladeshi citizenship alone" (generic `humanize`, `src/lib/catalog.ts:52`); My Matches shows "AU", "GB" instead of country names (`matches.tsx:30`); study plan shows raw `2026-11-26` dates (`study.tsx:90`) while the rest of the site shows "Nov 26, 2026". |
| B15 | Low | Scholarship filter submissions produce URLs with every empty parameter. | Choose Funding: Full, Search: `?q=&country=&funding=full&sort=name&region=&provider=...&verified=` (18 parameters). |
| B16 | Low | Mobile menu stays open after choosing the current page. | 390 px, `/scholarships`: open menu, tap Scholarships; menu remains open (it closes only when the path changes, `shell.tsx` `key={path}`). |

## Proposed improvements (not defects)

| ID | Severity | Proposal | Evidence |
|----|----------|----------|----------|
| P1 | High | Evaluate the profile fields users enter (IELTS bands, CGPA, experience, degree level), or say which fields affect matching. | The form has about 45 fields. Rules read only citizenship, residence, application country, degree recognition, English status, experience for one award, and preferred disciplines. Only two awards have rules (`matching.ts` rulebook); alignment showed "Unavailable" on the sampled cards, so the default "Highest profile alignment" order is effectively alphabetical. |
| P2 | High | Give scholarship cards a clear status and key facts: Open / Upcoming / Closed / Unconfirmed, deadline with countdown, stipend, degree level, Bangladesh eligibility, verification date, compare action. Hide or demote closed cycles by default. | Cards show name, destination, funding, summary and a note such as "Within recorded dates". The default list starts with a closed award; 8 of 20 are past or confirmed closed and 9 have no closing date (seed count). Spec sections 5 and 22. |
| P3 | Medium | Add active filter chips and per-filter removal; add visible result counts to university and programme lists. | Only a "Clear filters" link on scholarships; academic lists show no count. |
| P4 | Medium | Put useful data on university and programme rows, and make comparison informative. | University rows show name, city, bookmark, compare only. The comparison had four rows, one all "Not verified". Spec section 5. |
| P5 | Medium | Add search, skill and access filters to the resource library and mock tests. | `/ielts/resources`: 46 rows, no controls, 10741 px tall at 390. Screenshot 11. |
| P6 | Medium | Make the homepage a dashboard from browser data: saved deadlines, application progress, study tasks, next action. | After adding an application with a near deadline, `/` did not show it. |
| P7 | Medium | Connect catalogue and workspace: "Track this application" on detail pages, prefilled name, organisation, deadline and documents. | Applications are typed by hand; no link to a catalogue record. |
| P8 | Medium | Shorten and group long pages: filters, collapsible groups or a table of contents. | At 390: My Matches 11625 px, Programs 6711 px, Profile 4328 px; scholarship detail 3793 px with no section navigation. |
| P9 | Medium | Add global search or a command palette and breadcrumbs. | None present; detail pages have a single back link. Spec section 5. |
| P10 | Medium | One "back up everything" and "restore everything" action. | Profile, bookmarks, applications and IELTS each have a separate file in different places; profile backup is on Settings. |
| P11 | Low | Confirm or offer undo for removing a recording, a session or a task. | All three delete immediately; application deletion does confirm. |
| P12 | Low | Loading feedback on navigation for routes other than scholarships. | With `/universities` delayed 2.5 s, the old page stayed unchanged with no indicator. |
| P13 | Low | Include tasks and document status in CSV export. | CSV columns: name, organisation, status, deadline, interview, notes, interview notes. |
| P14 | Low | Make the saved bookmark state more obvious and move focus to the comparison on "View comparison". | Only the icon fill changes (`aria-pressed` is correct); focus stayed on BODY after "View comparison". |
| P15 | Low | Enlarge standalone text links on touch screens. | Many are 17 px high (country, university and My Matches pages). Inline links can be exempt from WCAG 2.5.8, and axe reported no target-size violation. |
| P16 | Low | Plain labels for application windows. | "Within recorded dates", "Window unconfirmed", "Recorded cycle closed"; "Within recorded dates" and "Upcoming deadline" returned the same five awards. |

## Coverage and data gaps seen on the live site

Counts are from `data/seeds/` on `improve-a`; the live lists showed 20 scholarships, 25 universities and 39 programmes.

- Scholarships (20): 17 without an application URL, 9 without a closing date or required documents, 8 without English requirements, 7 without tuition coverage.
- Sweden and Finland show "0 scholarships in the catalogue".
- Universities (25): 1 has a ranking profile, 8 have no programmes, 8 no admissions link, 19 no linked scholarship.
- Programmes (39): 31 without tuition or deadline note, 26 without English requirement or duration.
- Discipline page: 8 of 24 disciplines have no programmes.
- IELTS: 46 resources, 2 matching "video"; 15 mock test entries; built-in practice is two questions each for Listening and Reading, one Task 1 and one Task 2 writing prompt, three speaking topics. Vocabulary, Grammar and Pronunciation are a short routine plus links.
- Missing against spec sections 5 and 20: card view, sticky contents, recently visited, application priority and timeline view, funding comparison beyond the scholarship table, per-requirement document association, preparation guides.
- Admin routes are public placeholders reading "Administration is unavailable in this release."

## Link check notes (not counted as bugs)

`ror.org` returned 429 (rate limit). `migri.fi` and `lnu.se` served a bot challenge (403). Cambridge English, DAAD, DAAD Bangladesh and Study in NL failed from the script but loaded in the browser.

## Screenshots

In `docs/audit/screenshots/`: 01 stretched menu, 02 deadline sort, 03 stale filters, 04 off-screen profile error, 06 overdue task missing, 07 search miss, 08 invalid country code, 09 ambiguous links, 10 plural error, 11 unfiltered resource library.

## Suggested fix order

B1, B3, B2, B7, B9, then B5 and B6 together, B4, B8.
