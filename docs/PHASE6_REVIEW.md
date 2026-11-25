# Phase 6 review

A separate adversarial reread covered the academy routes, client storage and backup boundary, exercise keys, microphone lifecycle, response headers, mobile controls and source claims. The same author performed the implementation and review.

- Browser storage loads only after hydration. Private forms use client handlers and named data is never sent to a server. Backups have a version, input limits and schema validation. Restore and clear ask before replacing data.
- The recorder opens the microphone following a user action, stops its tracks on completion or navigation, and caps the saved clip. The document allows same-origin microphone consent so that navigation from the Academy works. The response policy permits data URLs only for media playback and the import schema restricts recordings to audio MIME types.
- Original short drills report exact answer counts and show explanations. They carry no predicted band. Progress separates provider-reported, official and self-assessed entries. Original Writing prompts and Speaking topics are independent practice material.
- The mobile planner uses date-labelled checkboxes and the existing keyboard focus treatment. Tested at 390 CSS pixels. Writing drafts have explicit save controls and recordings have playback and removal.
- Provider URLs and the shared verification date remain visible. The offline review report flags stale and future dates. Provider probing requires scoped policy approval.

The writing workspace stores one draft per task and the speaking workspace stores the latest recording. The Listening script uses an available local English voice and provides a written fallback. Full-length mocks stay with providers. Study tasks derive from the saved schedule and measured accuracy generates a review suggestion.
