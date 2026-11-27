# GradMeridian v2 design

The live production dashboard puts its introductory block above the deadlines and repeats routes from the sidebar in a catalogue tile strip. The first revision changed the palette and type but still used the same two persistent navigation regions and put discovery ahead of personal work. At a 900-pixel desktop height the vertical route list required its own scroll. On scholarship search, the long stack of shortcuts and filters competed with the first result.

## Visual directions

The three local browser studies use the same bundled DM Sans and Source Serif 4 files as the app. Each shows a light and dark treatment with a route index, action and ledger.

| Direction | Light and dark surfaces | Composition |
| --- | --- | --- |
| Index and Agenda | Lilac paper and violet ink, then aubergine and lilac | Horizontal route index, saved-work register and a dated agenda |
| Admissions Desk | Porcelain and oxide, then walnut and apricot | Persistent search workspace with subjects on the narrow side and records opposite |
| Study Journal | Glacial blue and petrol, then deep blue and cyan | Full-width working heading followed by an ordered practice queue |

Index and Agenda gives the overview and the route system a common hierarchy. Its tabular dates and ruled records fit an evidence-heavy catalogue. Stronger violet marks actions and selection while green, amber and grey indicate labelled status. A dark masthead unifies the two modules in both modes. IELTS carries the shared identity into a linear curriculum and a separate practice plan.

## Layout and interaction

- Desktop uses a two-level horizontal index. The masthead holds the module links, search and theme. A flat route band holds frequent destinations, with grouped disclosures for secondary routes. Phones and tablets use a bottom dock with home, funding, IELTS and a section menu.
- The dashboard has a quick-entry strip and two working regions for saved work and the upcoming deadline timeline. Browser data stays out of the server output. Capture the guest view after the empty state has appeared.
- Scholarship discovery puts search and filters beside the results. Quick filters read like a vertical checklist on wide screens and a scrollable strip on phones. The eligibility disclosure and deadline calendar stay in the filter area. University and programme search also use a filter pane.
- Award details start with a dossier heading and application summary. A full-width section index leads into a fact sheet and the evidence sections. Visa research provides a destination index and a horizontally scrollable statistics table with row and column headers.
- Budget plans put the funding-gap estimate before the long input ledger. Applications, documents, calendar and reminders have a local route index. Calendar and reminders align dates with tasks. IELTS starts with a skill list and a guided sequence and shows native progress in the study plan.
- CSS motion indicates a newly active route, an opened panel, an updated result set and a completed study task. The system reduced-motion preference is respected. The Account menu or mobile dock menu can disable motion on the current device. CSP stays in force.

## Round 3 refinement

Neutral paper and graphite replace the violet-tinted surfaces. Indigo marks actions and selection. DM Sans handles headings, labels and reading copy, and numbers use tabular spacing where values need comparison.

The desktop funding ledger puts deadlines beside identity, six facts on a raised strip and spouse status beside one evidence disclosure. Material visa notices stay visible. A native filter sheet keeps results first at compact widths and shares the same filter controls with the desktop rail. Universities, programmes, and IELTS resources use the same mobile search and filter pattern.

Anonymous home leads with recently verified opportunities. An authenticated overview adds ranked possibilities from the verified owner profile and keeps personal activity in the account workspace. Existing local visitor activity remains available. IELTS adds the next scheduled task, target and actual saved progress, while the practice tools display their live results, drafts and timers. Budget summaries distinguish tuition, living costs, expenses, funding and gap, with proof shown separately. Visa and shortlist views group claims, costs and their source evidence without combining incompatible statistics.
