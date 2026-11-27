import Link from "next/link";
import { Facts } from "@/components/editorial";
import { formatDate } from "@/lib/format-date";
import { preparationWindow, type Preparation } from "@/lib/intake-preparation";
import type { Scholarship } from "@/lib/scholarship-schema";

export function IntakeTimeline() {
  return <section className="detail-section" aria-labelledby="intake-timeline">
    <h2 id="intake-timeline">2028 Intake Preparation</h2>
    <p>Browse awards worth tracking for a 2028 master’s start, including closed calls. The timeline is a study plan. Each award shows its reviewed application dates and any tentative window.</p>
    <ol>
      <li><strong>Now through March 2027.</strong> Shortlist programmes, request transcripts and degree certificates, and assess your English level.</li>
      <li><strong>April through June 2027.</strong> Check early calls, organize references and employment evidence, and draft research plans where required.</li>
      <li><strong>July through September 2027.</strong> Check test scores against each programme, revise statements, and review visa and household costs.</li>
      <li><strong>October through December 2027.</strong> Recheck official calls and submission routes, apply where open, and calendar later deadlines.</li>
    </ol>
    <p><Link href="/bookmarks">Check updates for bookmarked awards</Link></p>
  </section>;
}

export function IntakePreparation({ preparation, item }: { preparation: Preparation; item: Scholarship }) {
  const { cycles } = preparation;
  const window = preparationWindow(preparation);
  return <section className="detail-section" id="intake-preparation">
    <h2>2028 intake preparation</h2>
    {window.status === "confirmed" ? <p><strong>Official 2028 application window published.</strong> See the reviewed call below for its dates and requirements.</p>
      : <p>2028 application dates and requirements are awaiting official verification.</p>}
    {window.status === "tentative" && <p><strong>Tentative 2028 window.</strong> {window.estimate.window}. {window.estimate.basis} <a href={window.estimate.source}>Source for estimate</a></p>}
    {window.status === "unknown" && <p>Tentative 2028 window unavailable.</p>}
    <p>Use the <a href="#eligibility">eligibility</a> and <a href="#application">document</a> sections to assemble evidence, then check the official call for updated criteria. Review <a href="#funding">funding</a> and <a href="#family">spouse visa rules</a> before budgeting for two.</p>
    {preparation.guidance && <p>{preparation.guidance}</p>}
    <h3>Reviewed application cycles</h3>
    {cycles.length ? <ol>{cycles.map((cycle) => <li key={cycle.id}>
      <strong>{cycle.intake}</strong>{cycle.announcement && " · Official announcement"}
      <Facts items={[["Opens", cycle.opens && formatDate(cycle.opens)], ["Closes", cycle.closes && formatDate(cycle.closes)]]} />
      {cycle.notes && <p>{cycle.notes}</p>}
      {cycle.references?.map(({ label, detail, source }) => <p key={label}><strong>{label}.</strong> {detail} <a href={source}>Official {label.toLowerCase()} source</a></p>)}
      <p><a href={cycle.source}>Official cycle evidence</a> · reviewed <time dateTime={cycle.reviewedOn}>{formatDate(cycle.reviewedOn)}</time></p>
    </li>)}</ol> : <p>No dated cycle is verified for this award.</p>}
    <p><a href={item.officialUrl}>Official award page</a>{item.applicationUrl && <> · <a href={item.applicationUrl}>Application portal</a></>}</p>
  </section>;
}
