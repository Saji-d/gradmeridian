import { Heading } from "@/components/editorial";
import { BookmarkLibrary } from "@/components/scholarship-bookmarks";
import { destination, formatDate, humanize } from "@/lib/catalog";
import { getScholarships } from "@/lib/scholarship-data";

export async function SavedScholarships({ compare = false }: { compare?: boolean }) {
  const { items } = await getScholarships();
  return <>
    <Heading title={compare ? "Compare scholarships" : "Bookmarks"} description={compare
      ? "Choose two or three saved scholarships to compare their funding, deadlines and eligibility."
      : "Revisit scholarships saved on this browser."} />
    <BookmarkLibrary compare={compare} items={items.map((item) => ({
      slug: item.slug, name: item.name, destination: destination(item.countryCode),
      funding: item.fundingType ? humanize(item.fundingType) : "Not verified",
      tuition: item.tuitionCoveragePct === null ? null : `${item.tuitionCoveragePct}%`,
      deadline: item.cycle?.closes ? formatDate(item.cycle.closes) : null,
      cycle: item.cycle?.label ?? null, notes: item.cycle?.notes ?? null,
      eligibility: item.bangladeshEligibility && humanize(item.bangladeshEligibility), english: item.english,
    }))} />
  </>;
}
