# GradMeridian v2 design

## Live review

Installed Chrome captures at 390, 768 and 1440 pixels showed a large decorative hero before the first deadline, a three-row mobile header, and closely matched visual weight for saved work and urgent dates. Scholarships stacked the timeline, quick filters and form before the first result. IELTS practice and secondary reference links needed a clearer priority. The planner's nested borders made it difficult to distinguish inputs from totals.

## Directions

| Direction | Light / dark | Type | Preview components |
| --- | --- | --- | --- |
| Field Notes | Chalk and forest / graphite and celadon | Source Serif 4 for headings, DM Sans for controls and reading | Deadline ledger, route tabs, solid actions, tinted work areas |
| Reading Room | Pink-white and mulberry / aubergine and rose | Geometric sans for headlines and controls | Split welcome, tinted reading panel, rose action |

The local verification folder contains both direction studies in light and dark, with system stand-ins for typography. Field Notes won because the same restrained system can carry a dense scholarship ledger and a structured IELTS sequence. Serif headings establish the academic identity while sans-serif controls keep requirements, dates and scores easy to scan. Forest and celadon provide a consistent action color across both themes. The accent tint, border and text together indicate selection.

## Layout and interaction

- The desktop sidebar groups routes by purpose. Compact screens use a section disclosure with the current location beside the control.
- The study overview places discovery and deadlines alongside each other, followed by personal work and the catalogue index.
- Catalogue rows, source facts and comparison tables use consistent ruling and tabular numerals. Forms use section breaks and visible field boundaries.
- IELTS leads with skill selection and puts the study sequence and reference library below it. Practice forms and recorded progress use the same layouts and controls as the application workspace.
- Native controls, CSS transitions and a short dialog entrance carry the motion. The stylesheet enables motion only when reduced motion is off. No animation dependency is shipped.
