"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { emptyPlanner, plannerSchema, plannerSlots } from "@/features/planner/record";
import { entry, recordAvailable } from "@/features/sync/store";
import { useAccountMode } from "@/features/sync/account";
import { useBookmarks } from "@/components/scholarship-bookmarks";
import { applicationsSchema, emptyApplications } from "@/features/applications/record";
import { useStudyRecord } from "@/features/ielts/study";
import { useLocalRecord } from "@/features/workspace/local-record";
import { daysBetween, dhakaDate, formatDate } from "@/lib/format-date";
import { applicationDeadlines, nextStudyDay, pendingDocuments, statusCounts } from "./summary";

/** Slug and display name of every public record, so bookmarks can be named. */
export type RecordNames = Record<"scholarships" | "universities" | "programs", Record<string, string>>;

function relative(today: string, date: string) {
  const days = daysBetween(today, date);
  if (days === 0) return "Today";
  if (days < 0) return `Past by ${-days} ${days === -1 ? "day" : "days"}`;
  return `${days} ${days === 1 ? "day" : "days"} left`;
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return <div className="overview-block"><h3>{title}</h3>{children}</div>;
}

const starts = [
  ["/my-matches", "Check which calls fit you", "Add your details and see what each call still asks for."],
  ["/scholarships?sort=deadline", "Bookmark an award", "Saved scholarships, universities and programmes show up here."],
  ["/applications", "Track an application", "Deadlines, status and required documents in one place."],
  ["/ielts/study-plan", "Make an IELTS study plan", "Get a dated next step for your target band."],
] as const;

export function BrowserOverview({ names }: { names: RecordNames }) {
  const mode = useAccountMode();
  const applications = useLocalRecord("gradmeridian-applications-v1", applicationsSchema, emptyApplications);
  const study = useStudyRecord();
  const bookmarks = {
    scholarships: useBookmarks(), universities: useBookmarks("universities"), programs: useBookmarks("programs"),
  };

  // Browser records are read after mounting, so the server never renders anything personal.
  if (!applications.record || !study.record) return mode === "browser" ? null : <p role="status">Loading account workspace…</p>;

  const today = dhakaDate();
  const { record } = applications;
  const saved = (["scholarships", "universities", "programs"] as const).flatMap((kind) =>
    bookmarks[kind].flatMap((slug) => names[kind][slug]
      ? [{ href: `/${kind}/${slug}`, name: names[kind][slug] }] : []));
  const next = nextStudyDay(study.record, today);
  const planner = mode === "account" && recordAvailable("planner") ? entry("planner") : undefined;
  const plans = planner && !planner.unreadable ? plannerSchema.safeParse(planner.value ?? emptyPlanner).data : undefined;
  const planned = plans ? plannerSlots.flatMap((slot) => {
    const slug = plans[slot].awardSlug;
    return slug ? [names.scholarships[slug] ?? "Saved scholarship scenario"] : [];
  }) : [];
  const warning = applications.status || study.status;
  const untouched = !warning && !record.applications.length && !record.documents.length && !saved.length
    && !study.record.plan && !study.record.sessions.length && !planned.length;

  if (untouched && mode === "browser") return <section className="surface-register" aria-labelledby="explore-next">
    <h2 id="explore-next">Start exploring</h2>
    <ul>
      <li><Link href="/scholarships?prepare=2028"><strong>Build an award shortlist</strong><span>Compare funding and 2028 application windows</span></Link></li>
      <li><Link href="/family"><strong>Check spouse and visa rules</strong><span>Compare entry, timing and work rights by destination</span></Link></li>
      <li><Link href="/programs"><strong>Find a master’s programme</strong><span>Filter by subject, language and destination</span></Link></li>
    </ul>
  </section>;
  if (untouched && !plans) return <section aria-labelledby="yours"><h2 id="yours">{mode === "browser" ? "Your saved work" : "Your next actions"}</h2><div className="overview">
    <p className="muted">Nothing is saved yet. Start with any of these.</p>
    <ul className="overview-start">{starts.map(([href, title, text]) =>
      <li key={href}><Link href={href} prefetch={false}><strong>{title}</strong><span>{text}</span></Link></li>)}</ul>
  </div></section>;

  const deadlines = applicationDeadlines(record);
  const counts = statusCounts(record);
  const documents = pendingDocuments(record);

  return <section aria-labelledby="yours"><h2 id="yours">{mode === "browser" ? "Your saved work" : "Your next actions"}</h2><div className="overview overview-active">
    {warning && <p className="workspace-notice">Some saved data could not be loaded. Open <Link href="/applications">Applications</Link> or <Link href="/ielts/progress">IELTS progress</Link> to restore a backup.</p>}
    <Block title={mode === "browser" ? "Your application deadlines" : "Track application deadlines"}>
      {deadlines.length ? <ul className="overview-list">{deadlines.slice(0, 3).map(({ id, name, date }) => <li key={id}>
        <a href={`/applications#${id}`}><strong>{name}</strong>
          <span><time dateTime={date}>{formatDate(date)}</time>, {relative(today, date).toLowerCase()}</span></a>
      </li>)}</ul> : <p className="muted">{record.applications.length ? "No unsent application has a deadline recorded."
        : <>No applications tracked yet. <Link href="/applications">Add one</Link></>}</p>}
      {counts.length > 0 && <ul className="overview-counts" aria-label="Applications by status">{counts.map(({ status, count }) =>
        <li key={status}><strong>{count}</strong> {status.toLowerCase()}</li>)}</ul>}
      {record.applications.length > 0 && <div className="overview-documents">
        <p><strong>Documents to prepare</strong></p>
        {documents.length ? <ul className="overview-tags">{documents.map((document) => <li key={document}>{document}</li>)}</ul>
          : <p className="muted">No required document is waiting. Set requirements inside each application.</p>}
        <p><Link className="standalone" href="/documents" prefetch={false}>Open the checklist</Link></p>
      </div>}
    </Block>
    <Block title="IELTS next step">
      <ul className="overview-list"><li>
        {next === null ? <Link href="/ielts/study-plan" prefetch={false}><strong>Make a study plan</strong>
          <span>{study.record.sessions.length ? "Your logged sessions are kept in progress." : "Set a target band and study days."}</span></Link>
          : next === "finished" ? <Link href="/ielts/study-plan" prefetch={false}><strong>Update your study plan</strong>
            <span>The saved plan has no study days left.</span></Link>
          : <Link href={next.task === "Timed mock" ? "/ielts/mock-tests" : `/ielts/${next.skill}`} prefetch={false}>
            <strong>{next.task}: {next.skill}</strong>
            <span><time dateTime={next.date}>{next.date === today ? "Today" : formatDate(next.date)}</time>, {study.record.plan!.minutes} minutes</span></Link>}
      </li>{study.record.sessions.length > 0 && <li><Link href="/ielts/progress" prefetch={false}>
        <strong>Review practice history</strong>
        <span>{study.record.sessions.length} logged {study.record.sessions.length === 1 ? "session" : "sessions"}</span>
      </Link></li>}</ul>
    </Block>
    <Block title={mode === "browser" ? "Bookmarked" : "Review saved opportunities"}>
      {saved.length ? <>
        <ul className="overview-list">{saved.slice(0, 4).map(({ href, name }) =>
          <li key={href}><Link href={href} prefetch={false}><strong>{name}</strong></Link></li>)}</ul>
        <p><Link className="standalone" href="/bookmarks" prefetch={false}>All {saved.length} {saved.length === 1 ? "bookmark" : "bookmarks"}</Link></p>
      </> : <p className="muted">Nothing bookmarked yet. <Link href="/scholarships">Find an award</Link></p>}
    </Block>
    {mode === "account" && <Block title="Plan your finances">
      <ul className="overview-list"><li><Link href="/planner" prefetch={false}>
        <strong>{planned.length ? "Continue your funding plan" : plans ? "Start a funding plan" : "Open the funding planner"}</strong>
        <span>{planned.length ? planned.join(" · ") : plans ? "Compare the costs and funding for an award." : "Saved plans are unavailable here."}</span>
      </Link></li></ul>
    </Block>}
  </div></section>;
}
