import { AcademicDiscovery } from "@/components/academic-discovery";
import { getAcademics } from "@/lib/scholarship-data";
import { BookmarksBackup } from "@/components/scholarship-bookmarks";
import { SavedScholarships } from "@/components/saved-scholarships";

export const metadata = { title: "Bookmarks" };

export default async function Bookmarks() {
  const catalogue = await getAcademics();
  return <>
    <SavedScholarships />
    <section className="detail-section"><h2>Saved universities</h2>
      <AcademicDiscovery kind="universities" catalogue={catalogue} savedOnly />
    </section>
    <section className="detail-section"><h2>Saved programmes</h2>
      <AcademicDiscovery kind="programs" catalogue={catalogue} savedOnly />
    </section>
    <BookmarksBackup />
  </>;
}
