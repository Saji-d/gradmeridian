import Link from "next/link";
import { ArrowRight, BookOpen, Building2, GraduationCap, MapPin, Trophy } from "lucide-react";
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
  return <>
    <SnapshotNotice />
    <section className="hero">
      <div className="hero-copy">
        <h1>Your world of<br className="hero-break" /> academic opportunities.</h1>
        <p>Scholarship funding, study destinations and postgraduate programmes from verified sources.</p>
        <Link href="/scholarships" className={buttonVariants()}>Explore scholarships <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <svg className="hero-globe" viewBox="0 0 320 280" fill="none" aria-hidden="true">
        <circle cx="172" cy="146" r="116" />
        <ellipse cx="172" cy="146" rx="75" ry="116" />
        <ellipse cx="172" cy="146" rx="30" ry="116" />
        <path d="M56 146h232M74 83q98 31 196 0M74 209q98-31 196 0M39 146h266M172 12v267" />
        <path d="M172 12v18m0 232v17" className="globe-axis" />
      </svg>
    </section>
    <div className="dashboard-grid">
      <section aria-labelledby="yours">
        <div className="section-heading"><h2 id="yours">Your saved work</h2></div>
        <div className="overview"><BrowserOverview names={names} /></div>
      </section>
      <section aria-labelledby="deadlines">
        <div className="section-heading"><h2 id="deadlines">Next scholarship deadlines</h2></div>
        <div className="deadline-panel">
          {deadlines.length ? deadlines.map((item) => <Link key={item.slug} href={`/scholarships/${item.slug}`} prefetch={false} className="deadline">
            <time dateTime={item.cycle!.closes!}>{shortDeadline(item.cycle)}</time>
            <strong>{item.name}</strong>
            <span>{[destination(item.countryCode), countdown(item.cycle, now), item.cycle?.tentative && "tentative"].filter(Boolean).join(", ")}</span>
          </Link>) : <p className="empty">No upcoming dates are recorded in the scholarship catalogue.</p>}
          {scholarships.verifiedOn && <Verify date={scholarships.verifiedOn} />}
        </div>
        <p><Link href="/scholarships?sort=deadline" prefetch={false} className="standalone">All scholarships by deadline</Link></p>
      </section>
    </div>
    <section className="next-step" aria-labelledby="explore">
      <h2 id="explore">Explore the catalogue</h2>
      <div className="directory catalogue">
        {([
          [Trophy, "Scholarships", "Funding, criteria and application sources", "/scholarships"],
          [MapPin, "Countries", "Higher education and student visa guidance", "/countries"],
          [Building2, "Universities", "Institution profiles and admissions links", "/universities"],
          [GraduationCap, "Programs", "Degrees, language requirements and tuition", "/programs"],
          [BookOpen, "IELTS Academy", "Test format, practice and study plan", "/ielts"],
        ] as const).map(([Icon, title, description, href]) => <Link key={href} href={href} prefetch={false} className="directory-item">
          <span className="tile-icon"><Icon size={19} aria-hidden="true" /></span>
          <span><strong>{title}</strong><small>{description}</small></span>
          <ArrowRight size={16} aria-hidden="true" />
        </Link>)}
      </div>
    </section>
  </>;
}
