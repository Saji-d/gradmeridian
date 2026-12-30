# Worker architecture

`python3 -m workers --source erasmus-plus` validates the registry and seeds and prints an offline fetch plan. `python3 -m workers.sync --dry-run --source erasmus-plus` performs a real bounded probe and writes a local review report. The dry run preserves the existing checkpoint and refresh cadence. Omit `--dry-run` to persist worker state in `.worker-state/checkpoint.json`. Both modes write only worker metadata and reports. Reviewers can mark a local queue item reviewed with `python3 -m workers.sync --resolve FINGERPRINT` using the fingerprint in the report. That command makes no requests.

```mermaid
flowchart TD
    A[Curated registry and reviewed links] --> B{Exact approval and due}
    B -->|Missing approval| Q[Manual review]
    B -->|Due| C[Deadline-supervised HTTPS subprocess]
    C --> D{Current robots and reviewed terms}
    D -->|Unavailable or changed| Q
    D -->|Allowed| E[Conditional target GET]
    E --> F[Hash and source adapter]
    F --> G[Validate scope and flag possible duplicates]
    G --> H[Checkpoint, health and review report]
    Q --> H
    H --> I[Operator verifies evidence and prepares reviewed seeds]
    I -. Operator import when catalogue changes .-> J[Published catalogue]
```

The approval list names the exact target, terms URL, reviewed terms SHA-256 and adapter. Each due probe fetches robots policies on both hosts, checks rules and requested pacing, then confirms the policy fingerprint before fetching content. Reported evidence includes HTTP status, allow decision and policy hashes when available. A terms fingerprint change requires a human re-review, including when only page markup changed. Approval changes invalidate cached validators.

HTTPS egress in the worker is limited to the approved target, terms and the corresponding robots URLs. The transport rejects redirects, non-global or mixed DNS answers, IP literals, alternate HTTPS ports, nonmatching TLS certificates, unexpected media types and encoded or oversized response bodies. It uses direct pinned TLS connections without environment proxies. The application-level allowlist covers HTTP destinations. The operating system supplies DNS and trust roots. A parent process enforces a 24-second wall-clock timeout on each network child and kills it on expiry, including during DNS and response headers.

The worker runs serially with up to two probes and a 60-second network work budget per invocation. Each probe gets eight total requests, at least one second between request starts and up to two retries for transient network or server failures, with two- and four-second backoff. Policy restrictions and throttle responses defer the target. A terms-page throttle also defers other sources sharing that exact policy until Retry-After or the default seven-day pause expires. Each probe checks separate rules for the target and terms paths and reuses the robots response when both share a host. Checkpoints retain last success across transient failures and advance only after a successful fetch and adapter check or a supported unchanged response.

A lock prevents overlapping local state writes. Each source update is atomically checkpointed. The state retains twelve runs and up to 150 review entries. Manual-only inventory is reported separately. If the queue is full, the retry preserves discovery state and re-fetches the evidence after a slot is available. Repeated evidence uses the same fingerprint, and a full queue surfaces new items in the current report. The scheduled workflow restores the previous checkpoint through the Actions cache. Cache eviction resets cadence and history until the next run builds a fresh baseline. Review artifacts contain structured evidence and hashes. The workflow never stores page bodies.

Programme and IELTS workers compare the known links against exact permissions. They use GET status and body hash when a link-only approval exists. The current registry clears none of those links, so those items go directly to manual review. Ranking information is curated separately from the worker. The private database migration supplies review and run tables for a later owner-approved integration. The admin route remains unavailable.

See [Phase 4 review](PHASE4_REVIEW.md), [pipeline](DATA_COLLECTION_PIPELINE.md) and [free-tier budget](FREE_TIER_BUDGET.md).

## Scholarship discovery and recurring intakes

The trial schedules review sync at 10:57 UTC on Monday, Wednesday and Friday, with manual dispatch available. Both use the default branch of `Saji-d/gradmeridian`. The sync checks approved listings when due and rotates the oldest attempted targets first under the shared two-probe limit. `WORKER_SCHEDULE_PAUSED=true` pauses scheduled runs. Open **Actions → Worker review sync → worker-review** and read `scholarship-discovery.txt` for leads, timing changes, and source status. `worker-review.json` includes HTTP and policy evidence. Use the review fingerprint with the existing resolve input after reviewing a batch. Fetch errors and policy refusals appear in the report and the job summary. A source error still lets the job upload evidence.

| Source | Scope and permissions |
|---|---|
| [Erasmus Mundus Catalogue](https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en) | EACEA’s first public results page, with project IDs and listed consortium URLs. The [Commission legal notice](https://commission.europa.eu/legal-notice_en) permits attributed reuse of EU-owned material under CC BY 4.0. Consortium links are evidence only. |
| [EduCanada international scholarship listing](https://www.educanada.ca/scholarships-bourses/non_can/index.aspx?lang=eng) | Global Affairs Canada listing titles and links, with rows explicitly described as short-term or unrelated exchanges filtered out. The [notice](https://www.educanada.ca/notices-avis.aspx?lang=eng) permits attributed non-commercial reuse of government material. |
| [European Education Area themed pages](SCHOLARSHIP_EXPANSION_BATCH_3.md#discovery-permission-decisions) | The exact English AI and cybersecurity, data and cloud computing pages. The worker collects only named programmes and their explicitly labelled links for review. The smart-cities theme approval covers only SMACCs, NORISK and IMFSE. |
| [Nuffic NL Scholarship](https://www.studyinnl.org/finances/nl-scholarship) | Read the explicitly announced academic year from the public national call. The [copyright notice](https://www.studyinnl.org/copyright) permits attributed non-commercial reuse (CC BY-NC 4.0). Both exact paths passed robots checks on 2026-11-29. Institutions publish their own dates and participation requirements. |

The approval list also includes the [Erasmus Mundus Joint Masters overview](https://erasmus-plus.ec.europa.eu/opportunities/individuals/students/erasmus-mundus-joint-masters) and the EEA [engineering](https://education.ec.europa.eu/study-in-europe/programmes-and-fields/programmes-by-theme/engineering-and-industrial-innovation) and [economics](https://education.ec.europa.eu/study-in-europe/programmes-and-fields/programmes-by-theme/economics-and-global-markets) themes.

Each approval covers an exact HTTPS URL. The generic user agent is `GradMeridian`. Adapters extract selected fields from visible listing rows. They skip scripts and never follow extracted links, run fetched code, or write to the catalogue or Supabase. Policies, redirects, HTTP errors and unfamiliar listing structure fail closed. Access remains manual for Swedish Institute, Study in Italy and Korean embassy notices with known access restrictions, and for the Swedish and Finnish university, DAAD, Italian, Australian, Japanese, Korean, Commonwealth and Chevening sources awaiting exact approval. The Italian ministry redirected the worker identity to an access challenge. DFAT policy requests failed during review.

Discovery deduplicates by project or canonical listing URL across runs and checks catalogue URLs, titles and explicit acronyms before reporting new leads. Recurring listings and their cached cycles survive closure and listings disappearing. A later published intake, opening or deadline is a review event. Only explicit, unambiguous cycle labels and dates (ISO or English month with day and year) in a supported listing row are extracted. Timing gaps in a new observation preserve previously seen dates in the same cycle. Matching consortium landing pages deduplicate listing leads. Project start and end dates, prior-year patterns and absent dates do not establish a 2028 application window. Reviewers verify eligibility, document requirements, funding and individual application status against the provider before publishing.

The artifact includes the 2028 recurring award watchlist from reviewed preparation entries. Its official links are manual review tasks where automated collection lacks explicit permission. Approved sources show their last successful check and whether it is overdue.

The best-effort cache holds up to 2,000 identities and the last 12 labeled intakes per identity. Eviction causes a fresh baseline, and the review artifact lasts eight days.

### Trial capacity

| Refresh interval after success | Approved targets |
|---|---|
| 6 days | EACEA catalogue, EduCanada listing |
| 14 days | EEA AI, cybersecurity/data/cloud, engineering, economics and smart cities themes, plus Nuffic NL Scholarship |
| 30 days | Erasmus Mundus Joint Masters overview |

The [registry](../data/sources/sources.json) and [exact approvals](../workers/approvals.py) define the nine targets. At those intervals, nominal demand is about 5.57 checks per week (2 × 7/6 + 6 × 7/14 + 7/30). With all three ticks and two probes each, six slots can sustain the average in favorable conditions. If all nine are due together, only six can be attempted in a full scheduled week. The other three need at least two more ticks.

After success, the checkpoint sets `next_check` to the run time plus the registry interval. The next eligible scheduled tick can be later. With punctual ticks, the two 6-day sources get a probe at best every 7 days on the schedule alone, the 14-day sources can run on the same weekday two weeks later, and the 30-day source first comes up after 30 or 31 days. If a previous run starts late, a later on-time run can arrive before the next-due timestamp and skip that source. The usage guard allows three weekly probes at 70% to below 80% usage and zero at 80% or higher or when the reading is stale, future-dated or invalid. Missing ticks, the time budget, retries, policy refusals and cooldowns further reduce successful refreshes. Seven targets share the Commission legal notice, so a persistent mismatch can consume attempts without refreshing those listings. Use the actual due and success times in trial reports to judge coverage.

### Publish a reviewed intake

1. Start with a timing lead in the artifact or a manually opened official notice. Match the exact award, consortium, track, applicant country and stable catalogue slug. Look up the official call yourself. The listing feed and its fingerprint are review pointers. Keep manual sources manual.
2. Verify the named academic intake, local application dates and submission route. Check the applicable eligibility, documents, funding and spouse evidence separately. Leave unresolved fields blank and describe conflicting versions in the evidence. Keep the source URL and date of review. If a source only describes a usual season, record it as an estimate with its basis.
3. Append a cycle to `data/seeds/intake-preparation.json`. Preserve previous entries and their IDs. Use a distinct persistent ID per intake and track. Copy older catalogue dates to this history before publishing a replacement cycle. Set `announcement: true` and the explicit `intakeYear` for a newly published official call with at least one official application date. Use that same ID for subsequent corrections to the call. Set neither announcement nor future dates for a forecast or historical backfill. Add source links to cycle references for details that differ from the current catalogue record.
4. Update the public scholarship seed separately where its current window and requirements can be updated from the same evidence. Review the prepared changes and run seed validation, tests and the build. Publish the reviewed commit and use the guarded catalogue import only when the base catalogue payload changes. Resolve the worker fingerprint after handling the evidence.
5. Opening Bookmarks shows unread announcements for the current bookmark library. Marking a cycle read records its public award and cycle ID in the existing bookmark record. The account path uses the same scoped RLS, revision checks and encrypted recovery as bookmarks. Guests use browser storage. Reviewed submission updates are public and no bookmark or read data enters the worker.

The preparation file is bundled with the app and is independent of the Supabase public snapshot. Publishing it requires an app deployment and no migration. The worker never publishes from its queue automatically.
