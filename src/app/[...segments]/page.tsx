import Link from "next/link";
import { notFound } from "next/navigation";
import { ScholarshipIntakeUpdates } from "@/components/saved-scholarships";
import { Heading } from "@/components/editorial";
import { IeltsLanguage, IeltsLibrary, IeltsOverview, IeltsPathway, IeltsSkill, languageTitles, libraryTitles } from "@/components/ielts-catalog";
import { StudyCatalog, studyTitles } from "@/components/study-catalog";
import { disciplines } from "@/lib/academic-schema";
import type { DiscoveryQuery } from "@/lib/academic-discovery";
import { countries, destination } from "@/lib/catalog";
import { getAcademics } from "@/lib/scholarship-data";
import { Facts } from "@/components/editorial";
import { ApplicationsWorkspace } from "@/features/applications/workspace";
import { StudyWorkspace } from "@/features/ielts/study";
import { skillNav } from "@/lib/navigation";

const applicationTitles = { applications: "Applications", documents: "Documents", calendar: "Calendar", notifications: "Reminders" };

const unavailable = {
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

function route(segments: string[], query: DiscoveryQuery = {}) {
  const [section, child] = segments;
  const key = segments.join("/");
  if (key === "disciplines") return { title: "Academic disciplines", page: <Disciplines /> };
  if (key === "ielts") return { title: "IELTS Academy", page: <IeltsOverview /> };
  if (key === "ielts/pathway") return { title: "IELTS learning pathway", page: <IeltsPathway /> };
  if (key === "ielts/study-plan" || key === "ielts/progress") {
    const page = child === "study-plan" ? "plan" : "progress";
    const title = page === "plan" ? "Study plan" : "IELTS progress";
    return { title, page: <><Heading title={title} /><StudyWorkspace page={page} /></> };
  }
  const skill = skillNav.find((entry) => entry.href === `/${key}`);
  if (skill) return { title: skill.label, page: <IeltsSkill skill={skill.id} /> };
  if (section === "ielts" && segments.length === 2 && hasKey(libraryTitles, child)) {
    return { title: libraryTitles[child], page: <IeltsLibrary section={child} query={query} /> };
  }

  if (section === "ielts" && segments.length === 2 && hasKey(languageTitles, child)) {
    return { title: languageTitles[child], page: <IeltsLanguage section={child} /> };
  }

  if (segments.length === 1 && hasKey(applicationTitles, section)) {
    const title = applicationTitles[section];
    return { title, page: <><Heading title={title} />{section === "notifications" && <ScholarshipIntakeUpdates />}<ApplicationsWorkspace page={section} /></> };
  }
  if (section === "applications" && segments.length === 2) {
    return { title: "Application details", page: <><Heading title="Application details" /><ApplicationsWorkspace page={section} id={child} /></> };
  }
  const title = hasKey(unavailable, key) ? unavailable[key] : undefined;
  if (!title) return null;

  return { title, page: <>
    <Heading title={title} />
    <div className="empty">
      <p>{section === "admin" ? "Administration is unavailable in this release." : "This feature is not built yet."}</p>
      <Link href={section === "ielts" ? "/ielts" : "/"}>Return to {section === "ielts" ? "IELTS Academy" : "Study Abroad"}</Link>
    </div>
  </> };
}

async function Disciplines() {
  const { programs } = await getAcademics();
  return <>
    <Heading title="Academic disciplines" description="Explore subjects and compare programme requirements, duration and costs." />
    <Facts items={[...disciplines].sort().map((discipline) => {
      const count = programs.filter((item) => item.discipline === discipline).length;
      return [discipline, count ? <Link href={`/programs?discipline=${encodeURIComponent(discipline)}`}>
        {count} {count === 1 ? "programme" : "programmes"}</Link> : "No programmes listed"];
    })} />
  </>;
}

type Props = { params: Promise<{ segments: string[] }>; searchParams: Promise<DiscoveryQuery> };

export async function generateMetadata({ params }: Props) {
  const segments = (await params).segments;
  const [section, slug] = segments;
  if (slug && segments.length === 2 && (section === "universities" || section === "programs")) {
    const catalogue = await getAcademics();
    const item = catalogue[section].find((entry) => entry.slug === slug);
    // Several programmes share a name, so their titles include the university.
    const university = item && "universitySlug" in item
      ? catalogue.universities.find((entry) => entry.slug === item.universitySlug)?.name : undefined;
    return { title: item ? [item.name, university].filter(Boolean).join(", ") : "Page not found" };
  }
  if (slug && segments.length === 2 && section === "countries") {
    const code = slug.toUpperCase();
    const title = countries.items.find((item) => item.slug === slug)?.name
      ?? ((await getAcademics()).universities.some((item) => item.countryCode === code && slug === code.toLowerCase())
        ? destination(code) : "Page not found");
    return { title };
  }
  if (segments.length === 1 && hasKey(studyTitles, section)) return { title: studyTitles[section] };
  const result = route(segments);
  return { title: result?.title ?? "Page not found" };
}

export default async function CatalogPage({ params, searchParams }: Props) {
  const segments = (await params).segments;
  const [section, slug] = segments;
  const query = await searchParams;
  if (segments.length <= 2 && hasKey(studyTitles, section)) {
    return <StudyCatalog section={section} slug={slug} query={query} />;
  }
  const result = route(segments, query);
  if (!result?.title) notFound();
  return result.page;
}
