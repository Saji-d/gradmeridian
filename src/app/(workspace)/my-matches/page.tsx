import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/loading";
import { Heading } from "@/components/editorial";
import { SnapshotNotice } from "@/components/snapshot-notice";
import { Matches } from "@/features/profile/matches";
import { ProfilePrivacy } from "@/features/profile/storage";
import { family, spouseLabels } from "@/lib/family";
import { getScholarships } from "@/lib/scholarship-data";

export const metadata = { title: "My Matches" };

const spouseStatuses = Object.fromEntries(family.items.map(({ code, spouseVisa }) => [
  code, spouseLabels[spouseVisa.status],
]));

async function MatchList() {
  const catalogue = await getScholarships().catch(() => null);
  return <>
    <SnapshotNotice />
    {catalogue ? <Matches awards={catalogue.items} now={new Date().toISOString()} spouseStatuses={spouseStatuses} />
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
