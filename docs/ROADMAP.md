# Roadmap

## Completed

Phases 1–9 are implemented in the repository. This includes local foundations and reviewed seeds; scholarship, country, university and programme discovery; bounded review automation; browser profile and matching; IELTS study; application tracking; and owner-only production account sync.

The shipped app has 163 scholarship records, 75 universities, 150 master's programmes, 16 country records, 46 IELTS resources and 18 mock tests in its bundled JSON datasets. These counts describe files in `data/seeds/`, not the independently published hosted catalogue.

## Outstanding priorities

- Resolve the policy block identified in the December 7 discovery investigation. EACEA and the EEA cybersecurity listing passed robots checks during the December 6 run, but the Commission legal-notice fingerprint differed from the reviewed approval, so neither listing was fetched. Review the current notice against the approved terms, record the decision and resolve the two policy alerts. Review the overdue EACEA, EduCanada and Smart Cities checks and track scheduled dispatch delays during the trial. [Worker review process](WORKER_ARCHITECTURE.md#scholarship-discovery-and-recurring-intakes)
- Continue source verification and data expansion only where reuse is permitted. Keep unknown eligibility, funding and deadline facts explicit.
- Complete broader eligibility coverage, comparable programme requirements, household affordability and post-study work guidance as supported evidence becomes available.
- Review operations and quota readings against provider dashboards; repository data does not reveal current account usage or hosted database state.

## Opportunity monitoring design

Later in-app notifications can surface relevant new opportunities, opening and deadline reminders, material changes to saved awards, outstanding documents, IELTS tasks and stale sources for administrators. Use visitor-controlled reminder intervals, deduplicate by event and subject, and apply the same access rules as the underlying records. Calendar ICS export uses known dates and time zones. Background job timing is best effort. Email is optional and subject to the zero-cost requirement. Calendar export and reminder features already exist; broader proactive notifications remain a design opportunity.
