import Link from "next/link";
import { notFound } from "next/navigation";
import { Heading } from "@/components/editorial";
import { IeltsLanguage, IeltsLibrary, IeltsOverview, IeltsSkill, languageTitles, libraryTitles } from "@/components/ielts-catalog";
import { StudyCatalog, studyTitle, studyTitles } from "@/components/study-catalog";
import { skillNav } from "@/lib/navigation";

const unavailable = {
  compare: "Compare",
  "my-matches": "My matches",
  applications: "Applications",
  documents: "Documents",
  calendar: "Calendar",
  bookmarks: "Bookmarks",
  notifications: "Notifications",
  profile: "Profile",
  settings: "Settings",
  "ielts/study-plan": "Study plan",
  "ielts/progress": "IELTS progress",
  admin: "Administration",
  "admin/sources": "Source administration",
  "admin/workers": "Worker administration",
  "admin/review": "Review queue",
  "admin/resources": "Resource administration",
  "admin/usage": "Usage administration",
};

function hasKey<T extends object>(object: T, key: PropertyKey): key is keyof T {
  return Object.hasOwn(object, key);
}

function route(segments: string[]) {
  const [section, child] = segments;
  const key = segments.join("/");
  if (segments.length <= 2 && hasKey(studyTitles, section)) {
    return { title: studyTitle(section, child), page: <StudyCatalog section={section} slug={child} /> };
  }
  if (key === "ielts") return { title: "IELTS Academy", page: <IeltsOverview /> };
  const skill = skillNav.find((entry) => entry.href === `/${key}`);
  if (skill) return { title: skill.label, page: <IeltsSkill skill={skill.id} /> };
  if (section === "ielts" && segments.length === 2 && hasKey(libraryTitles, child)) {
    return { title: libraryTitles[child], page: <IeltsLibrary section={child} /> };
  }

  if (section === "ielts" && segments.length === 2 && hasKey(languageTitles, child)) {
    return { title: languageTitles[child], page: <IeltsLanguage section={child} /> };
  }

  const title = hasKey(unavailable, key) ? unavailable[key]
    : section === "applications" && segments.length === 2 ? "Application details" : undefined;
  if (!title) return null;

  return { title, page: <>
    <Heading title={title} />
    <div className="empty">
      <p>{section === "admin" ? "Administration is unavailable in this release." : "This feature is not built yet."}</p>
      {key === "profile" && <p>Country exclusions will be a profile preference. The public catalogue shows all available verified records.</p>}
      <Link href={section === "ielts" ? "/ielts" : "/"}>Return to {section === "ielts" ? "IELTS Academy" : "Study Abroad"}</Link>
    </div>
  </> };
}

type Props = { params: Promise<{ segments: string[] }> };

export async function generateMetadata({ params }: Props) {
  const result = route((await params).segments);
  return { title: result?.title ?? "Page not found" };
}

export default async function CatalogPage({ params }: Props) {
  const result = route((await params).segments);
  if (!result?.title) notFound();
  return result.page;
}
