import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, AudioLines, Award, BookOpen, CalendarDays, ChartColumn, Library as Library_, Sparkles, SpellCheck, Timer, WholeWord } from "lucide-react";
import { AcademyJourney, SkillProgress } from "@/features/ielts/journey";
import { Facts, Heading, Row, Sources, TextList } from "@/components/editorial";
import { format, formatDate, humanize, mocks, resources } from "@/lib/catalog";
import { ObjectivePractice } from "@/features/ielts/objective";
import { PathwayCourse } from "@/features/ielts/pathway-course";
import { TimedMocks } from "@/features/ielts/timed-mock";
import { NextPractice } from "@/features/ielts/next-practice";
import { languageExercises } from "@/features/ielts/study-levels";
import { lessons } from "@/features/ielts/lessons";
import { WritingPractice } from "@/features/ielts/writing";
import { SpeakingPractice } from "@/features/ielts/speaking";
import { skillNav } from "@/lib/navigation";
import { filterLibrary, libraryLabel, type LibraryEntry } from "@/lib/library-filters";
import { FilterChips } from "./filter-chips";
import { ExplorerFilters } from "./explorer-filters";
import { LibraryFilterForm } from "./library-filter-form";
import { ShowMore } from "./show-more";

const aiResourceIds = ["bc-ready", "cam-write-improve", "elsa-speak"];

function accessLabel(access: string, registration: boolean | null) {
  const note = registration === null ? "registration unverified" : registration ? "registration required" : "no registration required";
  // "Free with registration" already says that registering is needed.
  return access === "free_registration" && registration ? libraryLabel(access) : `${libraryLabel(access)}, ${note}`;
}

type Resource = typeof resources.items[number];

function ResourceRow({ item, nested }: { item: Resource; nested?: boolean }) {
  return <Row external nested={nested} title={item.name} href={item.url}
    meta={`${item.provider}, ${item.official ? "official IELTS resource" : "third-party resource"}, ${libraryLabel(item.variant)}`}>
    <p>{accessLabel(item.access, item.registrationRequired)}</p>
    <details>
      <summary>About this resource<span className="sr-only">: {item.name}</span></summary>
      <p>{item.description}</p><p>{item.outcome}</p>
      {item.restrictions && <p>{item.restrictions}</p>}
    </details>
  </Row>;
}

function ResourceList({ items, nested }: { items: Resource[]; nested?: boolean }) {
  if (!items.length) return <p className="empty">No verified resources are available for this skill yet.</p>;
  return <div className="listing">{items.map((item) => <ResourceRow key={item.id} item={item} nested={nested} />)}</div>;
}

type Query = Record<string, string | string[] | undefined>;
const variants = ["academic", "both", "general_training"];

/** Search and filters, the result count, chips and the matching rows of one library. */
function Library<T>({ path, noun, items, describe, row, query }: {
  path: string; noun: [string, string]; items: T[]; describe: (item: T) => LibraryEntry;
  row: (item: T) => ReactNode; query: Query;
}) {
  const result = filterLibrary(items, describe, query);
  const total = result.items.length;
  return <div className="search-workbench library-workbench">
    <ExplorerFilters path={path} query={query}><LibraryFilterForm path={path} query={query} options={result.options} /></ExplorerFilters>
    <section aria-label="Library results">
    <FilterChips path={path} query={query} labels={{
      q: ["Search"], skill: ["Skill", libraryLabel], type: ["Type", libraryLabel], access: ["Access cost", libraryLabel],
    }} />
    <div className="section-heading results"><h2>{total} {total === 1 ? noun[0] : noun[1]}</h2></div>
    {total ? <ShowMore key={JSON.stringify(query)} noun={noun[1]} className="listing">{result.items.map(row)}</ShowMore>
      : <div className="empty"><p>Nothing matches this search and these filters.</p><Link href={path}>Show all {noun[1]}</Link></div>}
    </section>
  </div>;
}

export const languageTitles = { vocabulary: "Vocabulary", grammar: "Grammar", pronunciation: "Pronunciation" };

export function IeltsLanguage({ section }: { section: keyof typeof languageTitles }) {
  return <>
    <Heading title={languageTitles[section]} description="Practice with material from the resource library." date={resources.verifiedOn} />
    <div className="learning-board">
      <section className="learning-routine"><h2>Practice routine</h2><ol className="learning-steps">
        {lessons[section].map(task => <li key={task}>{task}</li>)}
      </ol>
        <h3>Try it</h3>
        {languageExercises[section].map(({ prompt, explanation }, index) => <div key={prompt}>
          <p>{prompt}</p>
          <details><summary>Review exercise {index + 1}</summary><p>{explanation}</p></details>
        </div>)}
      </section>
      <section><h2>Selected resources</h2><ResourceList nested items={resources.items.filter((item) => item.module === section)} /></section>
    </div>
  </>;
}

const studyTools = [
  ["/ielts/mock-tests", "Mock tests", "Full length and official", Timer],
  ["/ielts/pathway", "Open the learning pathway", "Courses by level", BookOpen],
  ["/ielts/progress", "Progress", "Your logged practice", ChartColumn],
  ["/ielts/study-plan", "Study plan", "Dates and target band", CalendarDays],
  ["/ielts/vocabulary", "Vocabulary", "Words in use", WholeWord],
  ["/ielts/grammar", "Grammar", "Accuracy drills", SpellCheck],
  ["/ielts/pronunciation", "Pronunciation", "Sounds and stress", AudioLines],
  ["/ielts/resources", "Resource library", "Publisher material", Library_],
  ["/ielts/ai-tools", "AI tools", "External feedback", Sparkles],
] as const;

export function IeltsOverview() {
  return <div className="academy-home checkpoint">
    <Heading title="IELTS Academy" description="Practice for the IELTS Academic test." />
    <AcademyJourney />
    <div className="academy-studio">
      <NextPractice />
      <section className="academy-selection" aria-labelledby="practice-skills">
        <h2 id="practice-skills">Choose a skill</h2>
        <div className="academy-skills">
          {skillNav.map(({ href, label, icon: Icon, id }) => {
            const skillFormat = format.modules.find((item) => item.module === id);
            return <Link key={href} href={href} data-skill={id}>
              <span className="tile-icon"><Icon size={23} aria-hidden="true" /></span>
              <strong>{label}</strong>
              <small>{skillFormat?.structure[0]}</small>
              <SkillProgress skill={id} />
              <ArrowRight className="skill-arrow" size={17} aria-hidden="true" />
            </Link>;
          })}
        </div>
      </section>
    </div>
    <section className="academy-library"><h2>Study and practice</h2>
      <nav className="study-tiles" aria-label="Study tools">
        {studyTools.map(([href, label, note, Icon]) => <Link href={href} key={href}>
          <Icon size={20} aria-hidden="true" /><strong>{label}</strong><span>{note}</span></Link>)}
        <Link href="/ielts/mock-tests?access=free&type=official"><Award size={20} aria-hidden="true" /><strong>Free official mock tests</strong><span>From test publishers</span></Link>
      </nav>
      <details className="checkpoint-disclosure">
        <summary>Exam guide and band scores</summary>
        <TextList items={format.notes} />
        <details className="band-scale"><summary>Official band labels</summary>
          <Facts items={format.bandScale.map(({ band, label }) => [`Band ${band}`, label])} />
        </details>
        <ResourceList nested items={resources.items.filter((item) =>
          item.id === "academic-overview" || item.category === "exam_day"
        )} />
      </details>
      <details className="checkpoint-disclosure">
        <summary>Sources &amp; Verification</summary>
        <p>Sources checked {formatDate(format.verifiedOn)}.</p>
        <Sources items={format.sources} />
      </details>
    </section>
  </div>;
}

export function IeltsPathway() {
  return <>
    <Heading title="IELTS learning pathway" description="Prepare for IELTS Academic with a baseline check, four courses and a timed rehearsal." />
    <PathwayCourse />
    <section className="detail-section">
      <h2>Free official short courses</h2>
      <a className="standalone" href="https://takeielts.britishcouncil.org/prepare/ielts-ready">British Council IELTS Ready</a>
      <p>The free membership includes short Listening and Speaking courses. A British Council account is required.</p>
      <p><Link href="/ielts/resources?type=videos">Watch official IELTS preparation videos</Link></p>
    </section>
  </>;
}

export function IeltsSkill({ skill }: { skill: "listening" | "reading" | "writing" | "speaking" }) {
  const skillFormat = format.modules.find((item) => item.module === skill);
  if (!skillFormat) return null;

  return <>
    <Heading title={humanize(skill)} description="IELTS Academic test format and practice resources." date={format.verifiedOn} />
    {(skill === "listening" || skill === "reading") && <p><Link className="standalone" href={`/ielts/mock-tests/${skill}`}>Take the full-length {skill} mock</Link></p>}
    <div className="practical-layout">
      {(skill === "listening" || skill === "reading") && <ObjectivePractice key={skill} skill={skill} />}
      {skill === "writing" && <WritingPractice />}
      {skill === "speaking" && <SpeakingPractice />}
      <aside aria-label="Test guidance">
        <details className="guide-fold" open><summary><h2>Test structure</h2></summary><TextList items={skillFormat.structure} /></details>
        <details className="guide-fold"><summary><h2>Question types</h2></summary><TextList items={skillFormat.questionTypes} /></details>
        <details className="guide-fold"><summary><h2>Scoring</h2></summary><p>{skillFormat.scoringNotes}</p></details>
        <details className="guide-fold"><summary><h2>Practice routine</h2></summary><TextList items={lessons[skill]} /></details>
      </aside>
    </div>
    <section className="detail-section"><h2>Practice resources</h2><ResourceList nested items={resources.items.filter((item) => item.module === skill)} /></section>
    <details className="detail-section checkpoint-disclosure">
      <summary>Sources &amp; Verification</summary>
      <Sources items={format.sources} />
    </details>
  </>;
}

export const libraryTitles = { resources: "Resource library", "mock-tests": "Mock tests", "ai-tools": "AI tools" };

export function IeltsLibrary({ section, query = {} }: { section: keyof typeof libraryTitles; query?: Query }) {
  if (section === "mock-tests") return <>
    <Heading title={libraryTitles[section]} description="Use the provider links to find practice tests and see what each offers for timing, access and feedback." date={mocks.verifiedOn} />
    <section className="workspace-panel" aria-label="Original full-length mocks">
      <h2>Full-length unofficial practice</h2>
      <p><Link className="standalone" href="/ielts/mock-tests/listening">Listening mock · 30 minutes</Link></p>
      <p><Link className="standalone" href="/ielts/mock-tests/reading">Academic Reading mock · 60 minutes</Link></p>
    </section>
    <p className="notice"><Link href="/ielts/progress">Log results from a practice test</Link></p>
    <Library path="/ielts/mock-tests" noun={["mock test", "mock tests"]} items={mocks.items} query={query}
      describe={(item) => ({ text: `${item.name} ${item.provider} ${item.scoring}`, skills: item.modules,
        type: item.official ? "official" : "third-party", access: item.access })}
      row={(item) => <Row key={item.id} external title={item.name} href={item.url}
        meta={`${item.provider}, ${item.official ? "official IELTS provider" : "third-party provider"}, ${libraryLabel(item.variant)}`}>
        <p>{item.modules.map(humanize).join(", ")}{item.durationMinutes ? `, ${item.durationMinutes} minutes` : ""}</p>
        <p>{accessLabel(item.access, item.registrationRequired)}</p>
        <details>
          <summary>Scoring and explanations<span className="sr-only">: {item.name}</span></summary>
          <p>{item.scoring}</p><p>{item.explanations ?? "Answer explanations unverified."}</p>
        </details>
      </Row>} />
    <TimedMocks />
  </>;

  const ai = section === "ai-tools";
  return <>
    <Heading title={libraryTitles[section]}
      description={ai ? "Explore publisher tools that offer automated feedback for IELTS or general English practice." : "Browse study guides, sample tasks and practice materials at their original publisher."}
      date={resources.verifiedOn} />
    {ai && <p className="notice">In-app AI feedback is not built yet. External services may collect practice drafts or recordings. Use fictional details in your submissions.</p>}
    {ai ? <ResourceList items={resources.items.filter((item) => aiResourceIds.includes(item.id))} />
      : <Library path="/ielts/resources" noun={["resource", "resources"]} query={query}
        items={[...resources.items].sort((a, b) => variants.indexOf(a.variant) - variants.indexOf(b.variant))}
        describe={(item) => ({ text: `${item.name} ${item.provider} ${item.description} ${item.outcome}`,
          skills: [item.module], type: item.category, access: item.access })}
        row={(item) => <ResourceRow key={item.id} item={item} />} />}
  </>;
}
