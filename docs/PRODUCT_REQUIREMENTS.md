# Product requirements

[Decision 0004](decisions/0004-browser-only-profile.md) supersedes the authentication and visitor data storage requirements in sections 16 and 29 of the original project specification. Visitors use browser-local personalization. Later [owner sign-in](decisions/0005-owner-sign-in.md) and [saved-work sync](decisions/0006-owner-saved-work.md) use Supabase Auth and owner-only database policies. Published catalogue reads can use Supabase with the bundled JSON as fallback.

GradMeridian helps prospective graduate students discover international study and funding options and prepare for IELTS. Official requirements are distributed across providers, institutions and annual calls. Students need a single place to browse that information with evidence, understand gaps and plan what to verify.

## Study Abroad

Show countries, universities, programmes and scholarships with official evidence. Preserve annual cycles and their exact scope. Present eligibility, funding, document requirements and deadlines when known. Browser bookmarks and My Matches support personal evaluation and saving opportunities. Application tracking remains planned.

## IELTS Academy

Explain the four skills and Academic test format, link to appropriately classified resources and distinguish official practice from third-party material. Later phases add practice sessions, mock-test workflows and study progress.

## Phase 1 acceptance

The two modules share a navigable local shell. Curated data comes from checked-in seeds. Each module explains future capabilities honestly. The database migration, offline worker checks, documentation and zero-cost local setup support the next implementation phases. See [implementation status](IMPLEMENTATION_STATUS.md) and [roadmap](ROADMAP.md).
