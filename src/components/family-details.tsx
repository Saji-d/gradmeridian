import { canadaPermitEvidence, canadaWorkPermit, studyFunds } from "@/lib/canada-study";
import { money, spouseLabels, togetherLabels, tone, workLabels } from "@/lib/family";
import type { FamilyRecord } from "@/lib/family-schema";
import { formatDate } from "@/lib/format-date";

const who = { student: "Student", spouse: "Spouse", both: "Both" };
const period = { month: "a month", year: "a year", once: "once" };

function Source({ href }: { href: string | null }) {
  return href && <> <a href={href}>Official source<span className="sr-only"> on {new URL(href).hostname}</span></a></>;
}

export function FamilySummary({ record, compact = false }: { record: FamilyRecord; compact?: boolean }) {
  const restriction = record.upcomingRestriction;
  const status = restriction?.status === "passed-not-in-force" ? "Passed, not in force." : "Proposed restriction.";
  const notice = restriction && <>
    {restriction.text}{" "}
    {restriction.effectiveDate ? `Effective ${formatDate(restriction.effectiveDate)}.` : "Effective date not confirmed."}
    <Source href={restriction.sourceUrl} />
  </>;
  return <>
    <p className="award-status family-status">
      <span className={`pill${tone(record.spouseVisa.status)}`}>{spouseLabels[record.spouseVisa.status]}</span>
      <span className={`pill${tone(record.together.status)}`}>{togetherLabels[record.together.status]}</span>
      <span className={`pill${tone(record.workRights.status)}`}>{workLabels[record.workRights.status]}</span>
    </p>
    {compact && ["conditional", "exception", "no"].includes(record.spouseVisa.status) &&
      <p className="award-restriction">{record.spouseVisa.summary}<Source href={record.spouseVisa.sourceUrl} /></p>}
    {restriction && (compact
      ? <p className="award-restriction"><strong>{status}</strong>{" "}{notice}</p>
      : <p className="workspace-notice"><strong>{status}</strong>{" "}{notice}</p>)}
  </>;
}

export function FamilyRestrictions({ record, heading: Heading = "h4" }: { record: FamilyRecord; heading?: "h3" | "h4" }) {
  return record.restrictions.length > 0 && <div className="visa-restrictions"><Heading>Conditions and restrictions</Heading>
    <ul>{record.restrictions.map((item) => <li key={item.text}>{item.text}<Source href={item.sourceUrl} /></li>)}</ul>
  </div>;
}

export function FamilyDetails({ record, heading: Heading = "h4" }: { record: FamilyRecord; heading?: "h3" | "h4" }) {
  const funds = record.code === "CA" ? studyFunds("CA") : record.funds;
  return <div className="family">
    <dl className="visa-answers">
      {([[ "Spouse visa", record.spouseVisa], ["Applying together", record.together], ["Spouse work rights", record.workRights]] as const)
        .map(([label, claim]) => <div key={label}><dt>{label}</dt><dd>{claim.summary}<Source href={claim.sourceUrl} /></dd></div>)}
    </dl>
    {record.code === "CA" && <p>For a new spousal open work permit under the master’s route, IRCC requires a full-time master’s lasting at least 16 months. The lower end of a stated duration range must meet that threshold. The student also needs the required study authorization and full-time enrolment in an eligible programme at a designated institution. IRCC lists separate doctoral, professional degree and designated programme routes, including the Francophone Minority Communities Student Pilot. <a href={canadaWorkPermit}>IRCC work permit routes</a> · <a href={canadaPermitEvidence}>IRCC evidence and conditions</a>.</p>}
    <details className="visa-method">
      <summary>How these answers were checked</summary>
      <p>{record.secondCheck
        ? "The visa, timing and work answers were checked against official pages a second time, and set to not confirmed where a page could not be read. Amounts, fees and processing times were mostly read only once. Statistics include source-specific access dates and limitations."
        : "Not yet checked a second time. Confirm each detail using the cited sources."}</p>
    </details>

    <div className="visa-money"><section>
    <Heading>Proof of funds (money to show, not money spent)</Heading>
    {funds.length ? <ul>{funds.map((item) => <li key={`${item.applies}-${item.amount}-${item.period}`}>
      {who[item.applies]}: {money(item.amount, item.currency)} {period[item.period]}. {item.note}<Source href={item.sourceUrl} /></li>)}</ul>
      : <p>Not confirmed.</p>}

    </section><section>
    <Heading>Visa fees</Heading>
    {record.fees.length ? <ul>{record.fees.map((item) => <li key={`${item.applies}-${item.label}`}>
      {who[item.applies]}: {item.label}, {money(item.amount, item.currency)}<Source href={item.sourceUrl} /></li>)}</ul>
      : <p>Not confirmed. This does not mean there is no fee.</p>}

    </section></div>
    <Heading>Processing time</Heading>
    {record.processing.length ? <ul>{record.processing.map((item) => <li key={item.text}>
      {who[item.applies]}: {item.text}<Source href={item.sourceUrl} /></li>)}</ul> : <p>Not published or not confirmed.</p>}

    {record.insurance && <p><strong>Health insurance.</strong> {record.insurance.summary}<Source href={record.insurance.sourceUrl} /></p>}
    {record.accommodation && <p><strong>Accommodation.</strong> {record.accommodation.summary}<Source href={record.accommodation.sourceUrl} /></p>}

    <Heading>Family money from scholarships</Heading>
    {record.allowances.length ? <ul>{record.allowances.map((item) => <li key={item.summary}>{item.summary}<Source href={item.sourceUrl} /></li>)}</ul>
      : <p>No family allowance confirmed. A fully funded award does not by itself pay for a spouse.</p>}

    <Heading>Student and dependant visa statistics</Heading>
    <p>{record.statisticsNote}</p>
    {record.statistics.length > 0 && <p>Historical outcomes describe past applicants. Any rate shown is not a personal probability.</p>}
    {record.statistics.length > 0 && <div className="compare-scroll" tabIndex={0} role="region" aria-label="Visa statistics">
      <table className="compare-table visa-statistics-table">
        <caption className="sr-only">Student and dependant visa outcomes by category, nationality and period</caption>
        <thead><tr>{["Category", "Applicants", "Period", "Decisions", "Rate (n)", "Source"].map((head) => <th scope="col" key={head}>{head}</th>)}</tr></thead>
        <tbody>{record.statistics.map((item) => <tr key={`${item.category}-${item.nationality}-${item.period}`}>
          <th scope="row">{item.category}</th>
          <td>{item.nationality === "BD" ? "Bangladeshi nationality" : "All nationalities"}</td>
          <td>{item.period}</td>
          <td>
            <div>Decided: {item.decidedCount === null ? "unavailable" : item.decidedCount.toLocaleString("en")}</div>
            <div>Approved/issued: {item.approvedCount === null ? "unavailable" : item.approvedCount.toLocaleString("en")}</div>
            <div>Refused: {item.refusedCount === null ? "unavailable" : item.refusedCount.toLocaleString("en")}</div>
            {item.withdrawnCount !== null && <div>Withdrawn: {item.withdrawnCount.toLocaleString("en")}</div>}
            {item.qualityFlags.map((flag) => <small className="visa-stat-flag" key={flag}>
              {flag === "small-count" ? "Small reported count (<20)" : flag === "low-reliability" ? "Low reliability (official flag)" : "Provisional"}
            </small>)}
          </td>
          <td>{item.rate === null ? "Unavailable" : `${(item.rate * 100).toFixed(1)}%`}
            <small className="visa-stat-flag">{item.sampleSize === null ? "Decision sample unavailable" : `n = ${item.sampleSize.toLocaleString("en")}`}</small>
            {item.rateBasis && <small className="visa-stat-flag">{item.rateBasis}</small>}</td>
          <td><a href={item.sourceUrl}>Official<span className="sr-only"> source for {item.category}</span></a>
            <small className="visa-stat-flag">Accessed {formatDate(item.accessedOn)}</small></td>
        </tr>)}</tbody>
      </table>
    </div>}

    {record.recentChanges.length > 0 && <><Heading>Recent and coming changes</Heading>
      <ul>{record.recentChanges.map((item) => <li key={item.text}>{item.date}: {item.text}<Source href={item.sourceUrl} /></li>)}</ul></>}

    {record.unknowns.length > 0 && <><Heading>Not confirmed</Heading>
      <ul>{record.unknowns.map((item) => <li key={item}>{item}</li>)}</ul></>}
    <p className="muted">Checked {formatDate(record.reviewedOn)}. Rules change: confirm with the official source before deciding.</p>
  </div>;
}
