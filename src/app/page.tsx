import Link from "next/link";
import { ArrowRight, Building2, CalendarDays, GraduationCap, MapPin, Trophy } from "lucide-react";
import { Verify } from "@/components/editorial";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { destination, upcomingDeadlines } from "@/lib/catalog";
import { countdown, describeDeadline } from "@/lib/deadline";
import { getScholarships } from "@/lib/scholarship-data";
import { buttonVariants } from "@/components/ui/button";

export default async function Dashboard() {
  const scholarships = await getScholarships();
  const now = new Date();
  const deadlines = upcomingDeadlines(now, scholarships.items).slice(0, 3);
  return <>
    <SnapshotNotice />
    <section className="hero">
      <div className="hero-copy">
        <h1>Your world of<br className="hero-break" /> academic opportunities.</h1>
        <p>Explore scholarship funding, research study destinations, and find postgraduate programs through verified sources.</p>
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
      <section aria-labelledby="explore">
        <div className="section-heading"><h2 id="explore">Explore the catalogue</h2></div>
        <div className="directory">
          {([
            [Trophy, "Scholarships", "Funding, criteria and application sources", "/scholarships"],
            [MapPin, "Countries", "Higher education and student visa guidance", "/countries"],
            [Building2, "Universities", "Institution profiles and admissions links", "/universities"],
            [GraduationCap, "Programs", "Degrees, language requirements and tuition", "/programs"],
          ] as const).map(([Icon, title, description, href]) => <Link key={href} href={href} prefetch={false} className="directory-item">
            <span className="tile-icon"><Icon size={19} aria-hidden="true" /></span>
            <span><strong>{title}</strong><small>{description}</small></span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>)}
        </div>
      </section>
      <section aria-labelledby="deadlines">
        <div className="section-heading"><h2 id="deadlines">Upcoming deadlines</h2><CalendarDays size={18} aria-hidden="true" /></div>
        <div className="deadline-panel">
          {deadlines.length ? deadlines.map((item) => <Link key={item.slug} href={`/scholarships/${item.slug}`} prefetch={false} className="deadline">
            <time dateTime={item.cycle!.closes!}>{describeDeadline(item.cycle)}</time>
            <strong>{item.name}</strong>
            <span>{destination(item.countryCode)} · {countdown(item.cycle, now)}{item.cycle?.tentative && " · Tentative"}</span>
            <small>{item.cycle?.notes}</small>
          </Link>) : <p className="empty">No upcoming dates are recorded in the scholarship catalogue.</p>}
          {scholarships.verifiedOn && <Verify date={scholarships.verifiedOn} />}
        </div>
      </section>
    </div>
    <section className="next-step">
      <div><h2>Prepare for IELTS</h2><p>Review the test format and find practice materials from their providers.</p></div>
      <Link href="/ielts" className={buttonVariants({ variant: "outline" })}>Open IELTS Academy <ArrowRight size={16} aria-hidden="true" /></Link>
    </section>
  </>;
}
