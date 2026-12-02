import Link from "next/link";
import { ArrowRight, Banknote, CalendarDays, FilePlus2, HeartHandshake, Search, Target, Trophy } from "lucide-react";
import { Verify } from "@/components/editorial";
import { Art, CountryArt } from "@/components/art";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { CatalogueSummary } from "@/features/dashboard/catalogue-summary";
import { BrowserOverview, type RecordNames } from "@/features/dashboard/overview";
import { destination, upcomingDeadlines } from "@/lib/catalog";
import { countdown, monthName, shortDeadline } from "@/lib/deadline";
import { dhakaDate } from "@/lib/format-date";
import { Milestones } from "@/features/dashboard/journey";
import { JourneyTimeline } from "@/features/dashboard/timeline";
import { getAcademics, getScholarships } from "@/lib/scholarship-data";
import { loadOwner } from "@/features/owner/session";
import { defaultExcludedCountries, hasProfile, profileImportSchema } from "@/features/profile/profile";
import { personalStatus, sortMatches } from "@/features/profile/matching";
import { Button } from "@/components/ui/button";

export default async function Dashboard() {
  const [scholarships, academics, owner] = await Promise.all([getScholarships(), getAcademics(), loadOwner()]);
  const now = new Date();
  const deadlines = upcomingDeadlines(now, scholarships.items).slice(0, 4);
  const universities = new Map(academics.universities.map((item) => [item.slug, item.name]));
  const names: RecordNames = {
    scholarships: Object.fromEntries(scholarships.items.map((item) => [item.slug, item.name])),
    universities: Object.fromEntries(universities),
    programs: Object.fromEntries(academics.programs.map((item) =>
      [item.slug, [item.name, universities.get(item.universitySlug)].filter(Boolean).join(", ")])),
  };
  const recent = [...scholarships.items].sort((a, b) => b.verifiedOn.localeCompare(a.verifiedOn)).slice(0, 4);
  const accountProfile = owner.state === "owner" ? profileImportSchema.safeParse(owner.record).data : undefined;
  const ranked = hasProfile(accountProfile?.profile) ? sortMatches(scholarships.items, accountProfile.profile,
    accountProfile.preferences ?? { includedCountries: [], excludedCountries: [...defaultExcludedCountries], prioritizedCountries: [] },
    "deadline", now).filter(({ tier }) => tier === 0).slice(0, 3) : [];
  const recommendations = owner.state === "owner" && <section className="surface-register" aria-labelledby="recommendations">
    <h2 id="recommendations">Matches to review</h2>
    {ranked.length ? <ul>{ranked.map(match => <li key={match.award.slug}>
      <Link href={`/scholarships/${match.award.slug}`}><strong>{match.award.name}</strong><span>{personalStatus(match)}</span></Link>
    </li>)}</ul> : <p>{hasProfile(accountProfile?.profile) ? "No open possibilities are available in the current ranking." : "Add your profile to review requirements against your plans."}</p>}
    <Link className="standalone" href="/my-matches">Open My Matches <ArrowRight size={16} aria-hidden="true" /></Link>
  </section>;
  const today = dhakaDate(now);
  const shortcuts = [
    ["/scholarships", "Explore scholarships", Trophy], ["/my-matches", "Check eligibility", Target],
    ["/scholarships/family-shortlist", "Spouse-friendly awards", HeartHandshake], ["/planner", "Plan finances", Banknote],
    ["/calendar", "Open calendar", CalendarDays], ["/applications", "Track an application", FilePlus2],
  ] as const;
  return <div className="command-centre checkpoint">
    <SnapshotNotice />
    <section className="mission" aria-labelledby="dashboard-title">
      <div className="mission-lead">
        <Art name="journey" className="mission-art" />
        <h1 id="dashboard-title">Your 2028 journey</h1>
        <form action="/scholarships" className="dashboard-search" role="search" aria-label="Search scholarship opportunities">
          <label className="sr-only" htmlFor="dashboard-search">Search scholarships</label>
          <input id="dashboard-search" name="q" type="search" placeholder="Search scholarships" maxLength={120} />
          <Button><Search size={17} aria-hidden="true" /> <span>Search</span></Button>
        </form>
        <Link className="mission-link" href="/scholarships?prepare=2028">2028 intake preparation <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
      <JourneyTimeline today={today} />
    </section>
    <Milestones />
    <nav className="shortcut-grid" aria-label="Shortcuts">
      {shortcuts.map(([href, label, Icon]) => <Link key={href} href={href} prefetch={false}>
        <Icon size={20} aria-hidden="true" /><span>{label}</span></Link>)}
    </nav>
    <div className="dashboard-grid">
      <div className="dashboard-main">
        <div className="command-work">
          <BrowserOverview names={names} />
          {recommendations}
        </div>
      </div>
      <aside className="dashboard-rail" aria-label="Catalogue activity">
        <section className="widget" aria-labelledby="deadlines">
          <h2 id="deadlines">Next scholarship deadlines</h2>
          <ol className="deadline-tiles">
            {deadlines.map((item) => <li key={item.slug}><Link href={`/scholarships/${item.slug}`} prefetch={false}>
              <time dateTime={item.cycle!.closes!}>
                <strong>{item.cycle!.closes!.slice(8, 10)}</strong><span>{monthName(item.cycle!.closes!.slice(0, 7), "short").slice(0, 3)}</span>
                <span className="sr-only">, {shortDeadline(item.cycle)}</span></time>
              <span><strong>{item.name}</strong>
                <span>{[destination(item.countryCode), countdown(item.cycle, now), item.cycle?.tentative && "tentative"].filter(Boolean).join(" · ")}</span></span>
            </Link></li>)}
          </ol>
          {!deadlines.length && <p className="empty">No upcoming dates are recorded in the scholarship catalogue.</p>}
          <Link href="/scholarships?sort=deadline" prefetch={false} className="standalone">All scholarships by deadline</Link>
          {scholarships.verifiedOn && <Verify date={scholarships.verifiedOn} />}
        </section>
      </aside>
    </div>
    <section className="explore-strip" aria-labelledby="explore">
      <div className="section-heading"><h2 id="explore">Where could you study?</h2>
        <span className="section-links"><Link className="standalone" href="/photo-credits" prefetch={false}>Photo credits</Link>
        <Link className="standalone" href="/countries" prefetch={false}>All countries</Link></span></div>
      <ul>{["CA", "DE", "SE", "FI", "IT", "JP", "KR", "AU"].map((code) => {
        const count = scholarships.items.filter((item) => item.countryCode === code).length;
        return <li key={code}><Link href={`/scholarships?country=${code}`} prefetch={false}>
          <CountryArt code={code} /><strong>{destination(code)}</strong><span>{count} {count === 1 ? "award" : "awards"}</span></Link></li>;
      })}</ul>
    </section>
    <section className="recent-strip" aria-labelledby="discover">
      <div className="section-heading"><h2 id="discover">Recently verified opportunities</h2>
        <Link className="standalone" href="/scholarships?sort=recent">Browse latest checks</Link></div>
      {recent.length ? <ul>{recent.map(item => <li key={item.slug}>
        <Link href={`/scholarships/${item.slug}`}><span className="award-code" aria-hidden="true">{item.countryCode}</span>
          <strong>{item.name}</strong><span>{destination(item.countryCode)}</span></Link>
      </li>)}</ul> : <p>No verified opportunities are listed.</p>}
    </section>
    <CatalogueSummary items={scholarships.items} now={now} />
  </div>;
}
