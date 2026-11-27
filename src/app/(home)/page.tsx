import Link from "next/link";
import { ArrowRight, CalendarDays, FilePlus2, Target, Trophy } from "lucide-react";
import { Verify } from "@/components/editorial";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { BrowserOverview, type RecordNames } from "@/features/dashboard/overview";
import { destination, upcomingDeadlines } from "@/lib/catalog";
import { countdown, shortDeadline } from "@/lib/deadline";
import { getAcademics, getScholarships } from "@/lib/scholarship-data";
import { buttonVariants } from "@/components/ui/button";

export default async function Dashboard() {
  const [scholarships, academics] = await Promise.all([getScholarships(), getAcademics()]);
  const now = new Date();
  const deadlines = upcomingDeadlines(now, scholarships.items).slice(0, 5);
  const universities = new Map(academics.universities.map((item) => [item.slug, item.name]));
  const names: RecordNames = {
    scholarships: Object.fromEntries(scholarships.items.map((item) => [item.slug, item.name])),
    universities: Object.fromEntries(universities),
    programs: Object.fromEntries(academics.programs.map((item) =>
      [item.slug, [item.name, universities.get(item.universitySlug)].filter(Boolean).join(", ")])),
  };
  return <div className="command-centre">
    <header className="command-title">
      <h1>Study Abroad workspace</h1>
      <Link href="/applications" className={buttonVariants()}><FilePlus2 size={17} aria-hidden="true" /> Track an application</Link>
    </header>
    <SnapshotNotice />
    <nav className="quick-entry" aria-label="Quick entry">
      <Link href="/scholarships"><Trophy size={18} aria-hidden="true" /> Explore scholarships <ArrowRight size={16} aria-hidden="true" /></Link>
      <Link href="/my-matches"><Target size={18} aria-hidden="true" /> Check eligibility <ArrowRight size={16} aria-hidden="true" /></Link>
      <Link href="/calendar"><CalendarDays size={18} aria-hidden="true" /> Open calendar <ArrowRight size={16} aria-hidden="true" /></Link>
    </nav>
    <div className="command-board">
      <section className="command-work" aria-labelledby="yours">
        <header><h2 id="yours">Your saved work</h2></header>
        <div className="overview"><BrowserOverview names={names} /></div>
      </section>
      <section className="command-agenda" aria-labelledby="deadlines">
        <header><h2 id="deadlines">Next scholarship deadlines</h2></header>
        <ol className="deadline-timeline">
          {deadlines.map((item) => <li key={item.slug}><Link href={`/scholarships/${item.slug}`} prefetch={false} className="deadline">
            <time dateTime={item.cycle!.closes!}>{shortDeadline(item.cycle)}</time>
            <strong>{item.name}</strong>
            <span>{[destination(item.countryCode), countdown(item.cycle, now), item.cycle?.tentative && "tentative"].filter(Boolean).join(", ")}</span>
          </Link></li>)}
        </ol>
        {!deadlines.length && <p className="empty">No upcoming dates are recorded in the scholarship catalogue.</p>}
        {scholarships.verifiedOn && <Verify date={scholarships.verifiedOn} />}
        <Link href="/scholarships?sort=deadline" prefetch={false} className="standalone">All scholarships by deadline</Link>
      </section>
    </div>
  </div>;
}
