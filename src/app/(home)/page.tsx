import Link from "next/link";
import { ArrowRight, Banknote, CalendarDays, FilePlus2, HeartHandshake, Search, Target, Trophy } from "lucide-react";
import { Verify } from "@/components/editorial";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { CatalogueSummary } from "@/features/dashboard/catalogue-summary";
import { BrowserOverview, type RecordNames } from "@/features/dashboard/overview";
import { destination, upcomingDeadlines } from "@/lib/catalog";
import { countdown, shortDeadline } from "@/lib/deadline";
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
  const discovery = <section className="surface-register" aria-labelledby="discover">
    <h2 id="discover">Recently verified opportunities</h2>
    {recent.length ? <ul>{recent.map(item => <li key={item.slug}>
      <Link href={`/scholarships/${item.slug}`}><strong>{item.name}</strong><span>{destination(item.countryCode)}</span></Link>
      <Verify date={item.verifiedOn} />
    </li>)}</ul> : <p>No verified opportunities are listed.</p>}
    <Link className="standalone" href="/scholarships?sort=recent">Browse latest checks <ArrowRight size={16} aria-hidden="true" /></Link>
  </section>;
  const recommendations = owner.state === "owner" && <section className="surface-register" aria-labelledby="recommendations">
    <h2 id="recommendations">Matches to review</h2>
    {ranked.length ? <ul>{ranked.map(match => <li key={match.award.slug}>
      <Link href={`/scholarships/${match.award.slug}`}><strong>{match.award.name}</strong><span>{personalStatus(match)}</span></Link>
    </li>)}</ul> : <p>{accountProfile ? "No open possibilities are available in the current ranking." : "Add your profile to review requirements against your plans."}</p>}
    <Link className="standalone" href="/my-matches">Open My Matches <ArrowRight size={16} aria-hidden="true" /></Link>
  </section>;
  return <div className="command-centre checkpoint">
    <SnapshotNotice />
    <div className="dashboard-grid">
      <div className="dashboard-main">
        <section className="dashboard-intro" aria-labelledby="dashboard-title">
          <header className="command-title">
            <h1 id="dashboard-title">Study Abroad workspace</h1>
          </header>
          <form action="/scholarships" className="dashboard-search" role="search" aria-label="Search scholarship opportunities">
            <label className="sr-only" htmlFor="dashboard-search">Search scholarships</label>
            <input id="dashboard-search" name="q" type="search" placeholder="Search scholarships" maxLength={120} />
            <Button><Search size={17} aria-hidden="true" /> Search</Button>
          </form>
          <div className="dashboard-actions">
            <Link href="/scholarships?prepare=2028">2028 intake preparation <ArrowRight size={16} aria-hidden="true" /></Link>
            {owner.state === "owner" && <Link href="/applications"><FilePlus2 size={17} aria-hidden="true" /> Track an application</Link>}
          </div>
        </section>
        {owner.state !== "owner" && <section className="guest-next" aria-labelledby="guest-next">
          <h2 id="guest-next">Next actions</h2>
          <nav className="quick-entry" aria-labelledby="guest-next">
            <Link href="/scholarships"><Trophy size={18} aria-hidden="true" /> Explore scholarships <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link href="/my-matches"><Target size={18} aria-hidden="true" /> Check eligibility <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link href="/scholarships/family-shortlist"><HeartHandshake size={18} aria-hidden="true" /> Spouse-friendly awards <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link href="/planner"><Banknote size={18} aria-hidden="true" /> Plan finances <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link href="/calendar"><CalendarDays size={18} aria-hidden="true" /> Open calendar <ArrowRight size={16} aria-hidden="true" /></Link>
            <Link href="/applications"><FilePlus2 size={18} aria-hidden="true" /> Track an application <ArrowRight size={16} aria-hidden="true" /></Link>
          </nav>
        </section>}
        <div className="command-work">
          <BrowserOverview names={names} />
          {recommendations}
        </div>
      </div>
      <aside className="dashboard-rail" aria-label="Catalogue activity">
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
        {discovery}
      </aside>
    </div>
    <CatalogueSummary items={scholarships.items} now={now} />
  </div>;
}
