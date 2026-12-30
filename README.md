<div align="center">

<img src="assets/banner.svg" alt="GradMeridian banner" width="100%">

<p><code>A local-first catalogue of graduate scholarships, programmes and IELTS practice, where every record links back to its official source</code></p>

<p>
<a href="https://gradmeridian.vercel.app"><img src="https://img.shields.io/badge/LIVE-gradmeridian.vercel.app-fbbf24?style=for-the-badge&labelColor=0B0E1A" alt="Live: gradmeridian.vercel.app"></a>
<a href="https://github.com/Saji-d/gradmeridian"><img src="https://img.shields.io/badge/SOURCE-GitHub-8B7CF6?style=for-the-badge&logo=github&logoColor=C084FC&labelColor=0B0E1A" alt="Source"></a>
<a href="https://github.com/Saji-d/gradmeridian/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Saji-d/gradmeridian/ci.yml?branch=main&style=for-the-badge&label=CI&labelColor=0B0E1A" alt="CI status"></a>
<a href="LICENSE"><img src="https://img.shields.io/badge/LICENSE-MIT-6366F1?style=for-the-badge&labelColor=0B0E1A" alt="MIT licence"></a>
</p>

<p>
<img src="https://img.shields.io/badge/Next.js%2016-0B0E1A?style=flat-square&logo=nextdotjs&logoColor=8B7CF6" alt="Next.js 16">
<img src="https://img.shields.io/badge/React%2019-0B0E1A?style=flat-square&logo=react&logoColor=8B7CF6" alt="React 19">
<img src="https://img.shields.io/badge/TypeScript-0B0E1A?style=flat-square&logo=typescript&logoColor=8B7CF6" alt="TypeScript">
<img src="https://img.shields.io/badge/Tailwind%20CSS%204-0B0E1A?style=flat-square&logo=tailwindcss&logoColor=8B7CF6" alt="Tailwind CSS 4">
<img src="https://img.shields.io/badge/Supabase-0B0E1A?style=flat-square&logo=supabase&logoColor=8B7CF6" alt="Supabase">
<img src="https://img.shields.io/badge/Python-0B0E1A?style=flat-square&logo=python&logoColor=8B7CF6" alt="Python">
<img src="https://img.shields.io/badge/Vitest-0B0E1A?style=flat-square&logo=vitest&logoColor=8B7CF6" alt="Vitest">
<img src="https://img.shields.io/badge/Playwright-0B0E1A?style=flat-square&logo=playwright&logoColor=8B7CF6" alt="Playwright">
<img src="https://img.shields.io/badge/Vercel-0B0E1A?style=flat-square&logo=vercel&logoColor=8B7CF6" alt="Vercel">
</p>

<p>
<a href="#-overview">Overview</a> · <a href="#-highlights">Highlights</a> · <a href="#-preview">Preview</a> · <a href="#-architecture">Architecture</a> · <a href="#-tech-stack">Tech Stack</a> · <a href="#-getting-started">Getting Started</a> · <a href="#-project-structure">Structure</a> · <a href="#-contributing">Contributing</a> · <a href="#-author">Author</a>
</p>

</div>

<img src="assets/divider.svg" width="100%" alt="">

## ◈ Overview

Funding rules, deadlines and test resources for graduate study are spread across provider sites. GradMeridian brings them into one searchable app and keeps a link to the official page beside every record, so you can check the source before you rely on it.

It has two modules that share one shell. **Study Abroad** covers scholarships, countries, universities and programmes, with eligibility checks, a planner and an application workspace. **IELTS Academy** covers the four skills, a writing workspace, browser-local speaking recordings, study plans and progress.

The default app runs from reviewed JSON in the repository. It needs no account, no database and no environment variables. Visitor data such as shortlists, profiles, application records, drafts and recordings stays in the browser. With a Supabase project configured, a single owner can sign in and keep a private profile and saved work, protected by row-level security. There is no visitor sign-up.

> **Honest scope.** This is a reference catalogue, not an advisor. Deadlines and rules change, and each record shows when its sources were last checked. Confirm every detail on the official provider page before you apply. It is not affiliated with or endorsed by the IELTS test owners.

<img src="assets/divider.svg" width="100%" alt="">

## ◈ Highlights

<table width="100%">
<tr>
<td width="33%" valign="top">

**Scholarships**<br/>
163 bundled scholarship records with funding, eligibility, cycle dates and official links. Filter, sort, share the filters as a URL and compare saved awards side by side.

</td>
<td width="33%" valign="top">

**Programmes and universities**<br/>
150 bundled programmes and 75 university profiles with teaching language, tuition and entry requirements, plus guides for 16 countries.

</td>
<td width="33%" valign="top">

**Eligibility and matching**<br/>
Cycle-bound rules check a profile against awards. Results sort open possibilities ahead of closed or ineligible ones. The profile works in the browser.

</td>
</tr>
<tr>
<td width="33%" valign="top">

**Planner**<br/>
Compare two awards with a cost and funding plan, using daily reference exchange rates with a dated fallback.

</td>
<td width="33%" valign="top">

**Application workspace**<br/>
Track status, notes, tasks, documents and deadlines. Export JSON backups, CSV and calendar files. Reminders follow the Asia/Dhaka time zone.

</td>
<td width="33%" valign="top">

**IELTS Academy**<br/>
Listening, reading, writing and speaking practice, including six original listening and reading drills, study plans and progress. The bundled dataset also lists 18 external mock tests.

</td>
</tr>
</table>

<img src="assets/divider.svg" width="100%" alt="">

## ◈ Preview

<div align="center">
<img src="docs/assets/readme/study-abroad.webp" alt="Study Abroad home" width="100%">
</div>

<table width="100%">
<tr>
<td width="50%" valign="top"><b>Scholarship explorer</b><br><img src="docs/assets/readme/scholarships.webp" alt="Scholarship explorer" width="100%"></td>
<td width="50%" valign="top"><b>Country discovery</b><br><img src="docs/assets/readme/countries.webp" alt="Country discovery" width="100%"></td>
</tr>
</table>

<div align="center">
<img src="docs/assets/readme/ielts.webp" alt="IELTS Academy" width="100%">
</div>

<table width="100%">
<tr>
<td width="78%" valign="top"><b>Dark mode</b><br><img src="docs/assets/readme/dark.webp" alt="Study Abroad in dark mode" width="100%"></td>
<td width="22%" valign="top"><b>On a phone</b><br><img src="docs/assets/readme/mobile.webp" alt="Scholarship explorer on mobile" width="100%"></td>
</tr>
</table>

Captured locally in guest mode with empty browser storage.

<img src="assets/divider.svg" width="100%" alt="">

## ◈ Architecture

The app is built from reviewed data, so it works without a backend. Supabase is optional: it can serve published catalogue reads and provides private sync for the owner.

```mermaid
flowchart LR
  U["Browser"] --> N["Next.js app<br/>App Router, React, TypeScript"]
  N --> J[("Reviewed JSON<br/>data/seeds")]
  N -. "optional published catalogue reads" .-> S[("Supabase PostgreSQL<br/>row-level security")]
  N -. "owner-only private sync" .-> S
  W["Python workers<br/>source checks and review report"] --> R["Review queue"]
  R -->|"human review and transactional import"| S
  U --> L[("Browser storage<br/>profile, shortlist, drafts")]
```

- Deterministic eligibility rules match profiles against award criteria without a model or external service.
- Records keep their source links and a last-verified date. Discovery workers check approved sources against robots and terms policies, then produce a review report. A person reviews changes before import.
- Database access goes through versioned migrations in `supabase/migrations/`, with owner-only tables behind row-level security. See the [database schema](docs/DATABASE_SCHEMA.md) and [system architecture](docs/SYSTEM_ARCHITECTURE.md).
- Hosting is designed to fit free tiers. See the [deployment notes](docs/DEPLOYMENT.md).

<img src="assets/divider.svg" width="100%" alt="">

## ◈ Tech Stack

| Layer | Technologies | Purpose |
|---|---|---|
| App | Next.js 16 (App Router), React 19, TypeScript | Two modules, Study Abroad and IELTS Academy, in one shell |
| Styling | Tailwind CSS 4, local UI primitives, Lucide icons | One design system with a colour per module |
| Data | Reviewed JSON seeds, optional Supabase PostgreSQL with row-level security | Works with no backend; optional published catalogue reads and owner-only private sync |
| Workers | Python 3 standard library | Source checks, the review report and migration checks |
| Testing | Vitest, Playwright, `unittest` | Unit, browser and worker tests |
| CI and hosting | GitHub Actions, Vercel | Checks on every pull request, free-tier hosting |

<img src="assets/divider.svg" width="100%" alt="">

## ◈ Getting Started

You need Node 24 and pnpm 12.23.0. Python 3 is only needed for the worker checks.

```sh
git clone https://github.com/Saji-d/gradmeridian.git
cd gradmeridian
pnpm install --frozen-lockfile
pnpm dev
```

Open the local URL that Next.js prints. No environment variables are required. To use owner sign-in, copy [.env.example](.env.example) to `.env.local` and fill in your own Supabase project values.

### Run the checks

```sh
pnpm lint
pnpm typecheck
pnpm test            # Vitest, 118 tests
pnpm build
pnpm test:e2e        # Playwright; first run: pnpm exec playwright install chromium
python3 -m workers --source erasmus-plus
python3 -m unittest discover -s workers/tests -v
```

CI runs these on every pull request. `./scripts/check-migrations.sh` applies the migrations to a throwaway PostgreSQL container and needs Docker.

<img src="assets/divider.svg" width="100%" alt="">

## ◈ Project Structure

<details>
<summary>Open the folder map</summary>

```text
src/app/, src/components/, src/lib/   routes, shared UI and app logic
data/seeds/                           reviewed catalogue and IELTS data
supabase/migrations/                  versioned database schema and policies
workers/                              Python source checks and review report
scripts/                              owner import and migration checks
tests/                                unit and browser tests
docs/                                 architecture, data sources, reviews, decisions
```

</details>

<img src="assets/divider.svg" width="100%" alt="">

## ◈ Contributing

Bug reports, data corrections and small fixes are welcome. For a data correction, link the official provider page. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and report security issues privately as described in [SECURITY.md](SECURITY.md).

The code is released under the [MIT licence](LICENSE). Photographs and source-provider material keep their own terms, listed in [NOTICE.md](NOTICE.md).

<img src="assets/divider.svg" width="100%" alt="">

## ◈ Author

**Sajidur Rahman Sajid**: Full-Stack Developer and AI engineer from Dhaka.<br>
BSc in CSE at American International University-Bangladesh (AIUB).

<p>
  <a href="https://www.sajidur.me"><img src="https://img.shields.io/badge/Portfolio-0B0E1A?style=flat-square&logo=googlechrome&logoColor=9B8CFA" alt="Portfolio"></a>
  <a href="https://www.linkedin.com/in/sajidur-rahman-sajid/"><img src="https://img.shields.io/badge/LinkedIn-0B0E1A?style=flat-square&logo=linkedin&logoColor=8B7CF6" alt="LinkedIn"></a>
  <a href="https://github.com/Saji-d"><img src="https://img.shields.io/badge/GitHub-0B0E1A?style=flat-square&logo=github&logoColor=EEF0FA" alt="GitHub"></a>
  <a href="mailto:sajid.stem@gmail.com"><img src="https://img.shields.io/badge/Email-0B0E1A?style=flat-square&logo=gmail&logoColor=9B8CFA" alt="Email"></a>
</p>
