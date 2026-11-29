"use client";

import Link from "next/link";
import { ArrowRight, BookOpenCheck, Check, FileCheck2, FilePlus2, Bookmark, Gauge } from "lucide-react";
import { useBookmarks } from "@/components/scholarship-bookmarks";
import { applicationsSchema, emptyApplications } from "@/features/applications/record";
import { useStudyRecord } from "@/features/ielts/study";
import { useLocalRecord } from "@/features/workspace/local-record";

/** Preparation milestones read from the saved records. Nothing is counted that the owner has not recorded. */
export function Milestones() {
  const applications = useLocalRecord("gradmeridian-applications-v1", applicationsSchema, emptyApplications).record;
  const study = useStudyRecord().record;
  const saved = useBookmarks();
  const ready = Boolean(applications && study);
  const steps = [
    { done: Boolean(study?.plan), title: "IELTS plan", detail: "Target band and study days", href: "/ielts/study-plan", icon: Gauge },
    { done: Boolean(study?.pathway?.baseline), title: "IELTS baseline", detail: "One timed practice test", href: "/ielts/pathway", icon: BookOpenCheck },
    { done: saved.length > 0, title: "Shortlist", detail: saved.length ? `${saved.length} saved` : "Save an award", href: "/scholarships?prepare=2028", icon: Bookmark },
    { done: Boolean(applications?.documents.length), title: "Documents",
      detail: applications?.documents.length ? `${applications.documents.length} prepared` : "Start the checklist", href: "/documents", icon: FileCheck2 },
    { done: Boolean(applications?.applications.length), title: "Application",
      detail: applications?.applications.length ? `${applications.applications.length} tracked` : "Track your first", href: "/applications", icon: FilePlus2 },
  ];
  const done = steps.filter((step) => step.done).length;
  const next = steps.find((step) => !step.done);

  return <section className="milestones" aria-labelledby="milestones" aria-busy={!ready}>
    <div className="milestone-head">
      <svg className="gauge" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15.9" />
        <circle className="gauge-value" cx="18" cy="18" r="15.9" pathLength="100" strokeDasharray={`${ready ? done * 20 : 0} 100`} />
      </svg>
      <div>
        <h2 id="milestones">Preparation</h2>
        <p>{ready ? `${done} of ${steps.length} milestones started` : "Loading saved progress…"}</p>
      </div>
      {ready && next && <Link className="milestone-next" href={next.href} prefetch={false}>Next: {next.title}<ArrowRight size={16} aria-hidden="true" /></Link>}
    </div>
    <ol>{steps.map(({ done, title, detail, href, icon: Icon }) => <li key={title} className={ready && done ? "done" : undefined}>
      <Link href={href} prefetch={false}>
        <span className="step-icon">{ready && done ? <Check size={18} aria-hidden="true" /> : <Icon size={18} aria-hidden="true" />}</span>
        <strong>{title}</strong><span>{detail}</span><span className="sr-only">{done ? ", started" : ", not started"}</span>
      </Link>
    </li>)}</ol>
  </section>;
}
