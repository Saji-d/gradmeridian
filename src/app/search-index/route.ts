import { destination } from "@/lib/catalog";
import { ieltsNav, ieltsPractice, studyNav, studyWorkspace } from "@/lib/navigation";
import { getAcademics, getScholarships } from "@/lib/scholarship-data";

// Public catalogue names only. Nothing about the visitor or the owner is read here.
export async function GET() {
  const [scholarships, academics] = await Promise.all([getScholarships(), getAcademics()]);
  const pages = (items: { href: string; label: string }[], kind: string) =>
    items.map(({ href, label }) => ({ href, label, kind }));
  const universities = new Map(academics.universities.map((item) => [item.slug, item]));
  return Response.json([
    ...pages(studyNav, "Page"), ...pages(studyWorkspace, "Workspace"),
    ...pages([{ href: "/my-matches", label: "My Matches" }, { href: "/profile", label: "Profile" }, { href: "/compare", label: "Compare scholarships" }], "Workspace"),
    ...pages([...ieltsNav, ...ieltsPractice].map(({ href, label }) => ({ href, label: `IELTS ${label}` })), "IELTS"),
    ...scholarships.items.map((item) => ({ href: `/scholarships/${item.slug}`, label: item.name, kind: "Scholarship", extra: destination(item.countryCode),
      terms: [item.provider, ...item.fields].join(" ") })),
    ...academics.universities.map((item) => ({ href: `/universities/${item.slug}`, label: item.name, kind: "University", extra: destination(item.countryCode) })),
    ...academics.programs.map((item) => ({ href: `/programs/${item.slug}`, label: item.name, kind: "Programme", extra: universities.get(item.universitySlug)?.name })),
  ]);
}
