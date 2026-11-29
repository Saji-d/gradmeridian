import { Heading } from "@/components/editorial";
import { BookmarkLibrary, IntakeNotifications } from "@/components/scholarship-bookmarks";
import { destination, humanize } from "@/lib/catalog";
import { describeDeadline } from "@/lib/deadline";
import { intakeAnnouncements, preparationEntries } from "@/lib/intake-preparation";
import type { Scholarship } from "@/lib/scholarship-schema";
import { SnapshotNotice } from "./snapshot-notice";
import { getScholarships } from "@/lib/scholarship-data";

const announcements = intakeAnnouncements(preparationEntries);
const announcedSlugs = new Set(announcements.map(({ slug }) => slug));

function intakeNames(items: Scholarship[]) {
  return Object.fromEntries(items.filter(({ slug }) => announcedSlugs.has(slug)).map(({ slug, name }) => [slug, name]));
}

export async function ScholarshipIntakeUpdates() {
  const names = announcements.length ? intakeNames((await getScholarships()).items) : {};
  return <IntakeNotifications announcements={announcements} names={names} />;
}

export async function SavedScholarships({ compare = false }: { compare?: boolean }) {
  const { items } = await getScholarships();
  return <>
    <SnapshotNotice />
    <Heading title={compare ? "Compare scholarships" : "Bookmarks"} description={compare
      ? "Choose two or three saved scholarships to compare their funding, deadlines and eligibility."
      : "Revisit the scholarships you saved."} />
    {!compare && <IntakeNotifications announcements={announcements} names={intakeNames(items)} />}
    <BookmarkLibrary compare={compare} items={items.map((item) => ({
      slug: item.slug, name: item.name, destination: destination(item.countryCode),
      funding: item.fundingType ? humanize(item.fundingType) : "Not verified",
      tuition: item.tuitionCoveragePct === null ? null : `${item.tuitionCoveragePct}%`,
      deadline: describeDeadline(item.cycle),
      cycle: item.cycle?.label ?? null, notes: item.cycle?.notes ?? null,
      eligibility: item.bangladeshEligibility && humanize(item.bangladeshEligibility), english: item.english,
    }))} />
  </>;
}
