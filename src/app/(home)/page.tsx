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
    <div className="dashboard-grid">
      <section className="hero">
        <div className="hero-copy">
          <h1>Plan your graduate study</h1>
          <p>Find verified funding and postgraduate programmes, then keep track of the applications you want to pursue.</p>
          <Link href="/scholarships" className={buttonVariants()}>Explore scholarships <ArrowRight size={16} aria-hidden="true" /></Link>
        </div>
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
    <section className="next-step" aria-labelledby="yours">
      <div className="section-heading"><h2 id="yours">Your saved work</h2></div>
      <div className="overview"><BrowserOverview names={names} /></div>
    </section>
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
