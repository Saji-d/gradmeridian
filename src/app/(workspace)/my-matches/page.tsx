import Link from "next/link";
import { cookies } from "next/headers";
import { accessCookie } from "@/features/owner/auth";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { Heading } from "@/components/editorial";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { Matches } from "@/features/profile/matches";
import { ProfilePrivacy } from "@/features/profile/storage";
import { family, spouseLabels } from "@/lib/family";
import { ProgrammeMatches } from "@/features/profile/programme-matches";
import { getCurrencyRates } from "@/lib/currency-rate-service";
import { getAcademics, getScholarships } from "@/lib/scholarship-data";

export const metadata = { title: "My Matches" };

const spouseStatuses = Object.fromEntries(family.items.map(({ code, spouseVisa }) => [
  code, spouseLabels[spouseVisa.status],
]));

async function MatchList() {
  const hasSession = (await cookies()).has(accessCookie);
  const [catalogue, academic, rates] = await Promise.all([
    getScholarships().catch(() => null),
    hasSession ? getAcademics() : null,
    hasSession ? getCurrencyRates().catch(() => null) : null,
  ]);
  const now = new Date().toISOString();
  return <>
    <SnapshotNotice />
    {academic && <ProgrammeMatches catalogue={academic} awards={catalogue?.items ?? []} rates={rates?.payload ?? null} now={now} />}
    {catalogue ? <Matches awards={catalogue.items} now={now} spouseStatuses={spouseStatuses} />
      : <p role="status">The scholarship catalogue is unavailable. Try again later.</p>}
  </>;
}

export default function MatchesPage() {
  return <>
    <Heading title="My Matches" description="Review the qualifications in each call and see where your profile still needs evidence." />
    <ProfilePrivacy />
    <nav className="workspace-links" aria-label="Matching settings">
      <Link href="/profile">Edit profile</Link>
      <Link href="/settings">Destination settings</Link>
    </nav>
    <Suspense fallback={<Loading label="Loading the scholarship catalogue…" />}><MatchList /></Suspense>
  </>;
}
