import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Facts, Heading, Row, Sources, TextList } from "@/components/editorial";
import { format, humanize, mocks, resources } from "@/lib/catalog";
import { ObjectivePractice } from "@/features/ielts/objective";
import { lessons } from "@/features/ielts/lessons";
import { WritingPractice } from "@/features/ielts/writing";
import { SpeakingPractice } from "@/features/ielts/speaking";
import { skillNav } from "@/lib/navigation";

const aiResourceIds = ["bc-ready", "cam-write-improve", "elsa-speak"];

function accessLabel(access: string, registration: boolean | null) {
  return `${humanize(access)} / ${registration === null ? "Registration unverified" : registration ? "Registration required" : "No registration required"}`;
}

function ResourceList({ items, nested }: { items: typeof resources.items; nested?: boolean }) {
  if (!items.length) return <p className="empty">No verified resources are available for this skill yet.</p>;
  return <div className="listing">{items.map((item) => <Row key={item.id} external nested={nested}
    title={item.name} href={item.url} meta={`${item.provider} / ${item.official ? "Official IELTS resource" : "Third-party resource"} / ${humanize(item.variant)}`}>
    <p>{item.description}</p><p>{item.outcome}</p>
    <p>{accessLabel(item.access, item.registrationRequired)}</p>
    {item.restrictions && <p>{item.restrictions}</p>}
  </Row>)}</div>;
}

export const languageTitles = { vocabulary: "Vocabulary", grammar: "Grammar", pronunciation: "Pronunciation" };

export function IeltsLanguage({ section }: { section: keyof typeof languageTitles }) {
  return <>
    <Heading title={languageTitles[section]} description="Practice with material from the resource library." date={resources.verifiedOn} />
    <section className="detail-section"><h2>Practice routine</h2><TextList items={lessons[section]} /></section>
    <ResourceList items={resources.items.filter((item) => item.module === section)} />
  </>;
}

export function IeltsOverview() {
  return <>
    <Heading title="IELTS Academy" description="Understand the Academic test format and prepare with practice material from IELTS providers and other publishers." date={format.verifiedOn} />
    <section className="detail-section"><h2>Start studying</h2><TextList items={[
      "Read the Academic test format, then try one Listening or Reading exercise.",
      "Use a provider practice test to identify which skill needs more time.",
      "Set a study plan and log the results you want to compare as you practise.",
    ]} /></section>
    <div className="directory skills">
      {skillNav.map(({ href, label, icon: Icon, id }) => {
        const skillFormat = format.modules.find((item) => item.module === id);
        return <Link key={href} href={href} className="directory-item">
          <span className="tile-icon"><Icon size={19} aria-hidden="true" /></span>
          <span><strong>{label}</strong><small>{skillFormat?.structure[0]}</small></span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>;
      })}
    </div>
    <section className="detail-section"><h2>Study and practice</h2>
      <div className="library-links">
        <Link href="/ielts/study-plan">Study plan</Link>
        <Link href="/ielts/progress">Progress</Link>
        <Link href="/ielts/resources">Resource library</Link>
        <Link href="/ielts/mock-tests">Mock tests</Link>
        <Link href="/ielts/ai-tools">AI tools</Link>
        {Object.entries(languageTitles).map(([key, title]) => <Link href={`/ielts/${key}`} key={key}>{title}</Link>)}
      </div>
      <ResourceList nested items={resources.items.filter((item) =>
        item.id === "academic-overview" || item.category === "exam_day"
      )} />
    </section>
    <section className="detail-section"><h2>Test format and scoring</h2><TextList items={format.notes} />
      <details className="band-scale"><summary>Official band labels</summary>
        <Facts items={format.bandScale.map(({ band, label }) => [`Band ${band}`, label])} />
      </details>
    </section>
    <Sources items={format.sources} />
  </>;
}

export function IeltsSkill({ skill }: { skill: "listening" | "reading" | "writing" | "speaking" }) {
  const skillFormat = format.modules.find((item) => item.module === skill);
  if (!skillFormat) return null;

  return <>
    <Heading title={humanize(skill)} description="IELTS Academic test format and practice resources." date={format.verifiedOn} />
    {(skill === "listening" || skill === "reading") && <ObjectivePractice key={skill} skill={skill} />}
    {skill === "writing" && <WritingPractice />}
    {skill === "speaking" && <SpeakingPractice />}
    <section className="detail-section"><h2>Test structure</h2><TextList items={skillFormat.structure} /></section>
    <section className="detail-section"><h2>Question types</h2><TextList items={skillFormat.questionTypes} /></section>
    <section className="detail-section"><h2>Scoring</h2><p>{skillFormat.scoringNotes}</p></section>
    <section className="detail-section"><h2>Practice routine</h2><TextList items={lessons[skill]} /></section>
    <section className="detail-section"><h2>Practice resources</h2><ResourceList nested items={resources.items.filter((item) => item.module === skill)} /></section>
    <Sources items={format.sources} />
  </>;
}

export const libraryTitles = { resources: "Resource library", "mock-tests": "Mock tests", "ai-tools": "AI tools" };

export function IeltsLibrary({ section }: { section: keyof typeof libraryTitles }) {
  if (section === "mock-tests") return <>
    <Heading title={libraryTitles[section]} description="Use the provider links to find practice tests and see what each offers for timing, access and feedback." date={mocks.verifiedOn} />
    <p className="notice"><Link href="/ielts/progress">Log results from a practice test</Link></p>
    <div className="listing">{mocks.items.map((item) => <Row key={item.id} external title={item.name}
      href={item.url} meta={`${item.provider} / ${item.official ? "Official IELTS provider" : "Third-party provider"} / ${humanize(item.variant)}`}>
      <p>{item.modules.map(humanize).join(", ")}{item.durationMinutes ? ` / ${item.durationMinutes} minutes` : ""}</p>
      <p>{accessLabel(item.access, item.registrationRequired)}</p><p>{item.scoring}</p>
      <p>{item.explanations ?? "Answer explanations unverified."}</p>
    </Row>)}</div>
  </>;

  const ai = section === "ai-tools";
  return <>
    <Heading title={libraryTitles[section]}
      description={ai ? "Explore publisher tools that offer automated feedback for IELTS or general English practice." : "Browse study guides, sample tasks and practice materials at their original publisher."}
      date={resources.verifiedOn} />
    {ai && <p className="notice">In-app AI feedback is not built yet. External services may collect practice drafts or recordings. Use fictional details in your submissions.</p>}
    {ai ? <ResourceList items={resources.items.filter((item) => aiResourceIds.includes(item.id))} /> :
      [["Academic", "academic"], ["Shared by both test types", "both"], ["General Training", "general_training"]].map(([title, variant]) =>
        <section key={variant} className="detail-section">
          <h2>{title}</h2>
          <ResourceList nested items={resources.items.filter((item) => item.variant === variant)} />
        </section>,
      )}
  </>;
}
