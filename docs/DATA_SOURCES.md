# Data sources

The [source registry](../data/sources/sources.json) records domains, ownership, trust, review cadence and permission. The [seed guide](../data/README.md) describes how records link to official evidence.

- Provider instructions and published calls establish scholarship requirements. Embassy and nominated partner guidance can qualify national procedures. [Scholarship research](research/scholarships.md)
- Official institution, admissions and government education pages establish programme and country facts. ROR identifies institutions. Ranking editions need publisher evidence. [University research](research/universities.md)
- IELTS owners and authorized providers establish test format, rubrics and official practice. Third-party resources retain their access classification. [IELTS research](research/ielts.md)
- Spouse and student-family claims in `data/seeds/family.json` are assembled by `scripts/build-family.py` from reviewed country records and use official government, immigration, embassy, education, scholarship-provider or visa-application service pages only. Each published claim and figure carries its source URL; unknowns remain unknown rather than being inferred. The dataset does not calculate couple living costs or convert amounts to BDT.

Treat registry permissions as a documented snapshot requiring review before any new automated use. Use human verification where terms or robots access are ambiguous. The 2026-11-26 data audit found Nordic candidate sources whose robots policies and automated-use terms had not been checked; keep those sources manual/unknown until reviewed. Swedish Institute access is registered as restricted. Do not automate access to restricted sources or assume a proposed registry entry is approved.

When sources disagree or a date is unavailable, record the conflict or unknown with its source scope. Preserve null/unknown values rather than filling them from prior cycles or typical requirements. The current scholarship records have record-level sources and verification dates, but not structured per-field provenance and checked dates. Prefer recording provider, edition/year, ranking category, official profile URL and verification date for rankings only after permission for the intended use is established. QS terms are conditional; no redistribution permission for THE or ARWU/ShanghaiRanking numeric data was verified in the audit. ROR/OpenAlex metadata must not be presented as rankings.

See the [Product Audit](PRODUCT_AUDIT.md) for the audited data gaps and the [research notes](audit/data-audit.md) for the Nordic candidate evidence and ranking limitations.
