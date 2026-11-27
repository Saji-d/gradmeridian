"use client";

import Link from "next/link";
import type { ReactNode } from "react";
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

export function BrowserOverview({ names, discovery }: { names: RecordNames; discovery: ReactNode }) {
  const mode = useAccountMode();
  const applications = useLocalRecord("gradmeridian-applications-v1", applicationsSchema, emptyApplications);
  const study = useStudyRecord();
  const bookmarks = {
    scholarships: useBookmarks(), universities: useBookmarks("universities"), programs: useBookmarks("programs"),
  };

  // Browser records are read after mounting, so the server never renders anything personal.
  if (!applications.record || !study.record) return mode === "browser" ? discovery : <p role="status">Loading account workspace…</p>;

  const today = dhakaDate();
  const { record } = applications;
  const saved = (["scholarships", "universities", "programs"] as const).flatMap((kind) =>
    bookmarks[kind].flatMap((slug) => names[kind][slug]
      ? [{ href: `/${kind}/${slug}`, name: names[kind][slug] }] : []));
  const next = nextStudyDay(study.record, today);
  const warning = applications.status || study.status;
  const untouched = !warning && !record.applications.length && !record.documents.length && !saved.length
    && !study.record.plan && !study.record.sessions.length;

  if (untouched && mode === "browser") return discovery;
  if (untouched) return <section aria-labelledby="yours"><h2 id="yours">Your saved work</h2><div className="overview">
    <p className="muted">Nothing is saved yet. Start with any of these.</p>
    <ul className="overview-start">{starts.map(([href, title, text]) =>
      <li key={href}><Link href={href} prefetch={false}><strong>{title}</strong><span>{text}</span></Link></li>)}</ul>
  </div></section>;

  const deadlines = applicationDeadlines(record);
  const counts = statusCounts(record);
  const documents = pendingDocuments(record);

  return <section aria-labelledby="yours"><h2 id="yours">Your saved work</h2><div className="overview overview-active">
    {warning && <p className="workspace-notice">Some saved data could not be loaded. Open <Link href="/applications">Applications</Link> or <Link href="/ielts/progress">IELTS progress</Link> to restore a backup.</p>}
    <Block title="Your application deadlines">
      {deadlines.length ? <ul className="overview-list">{deadlines.slice(0, 3).map(({ id, name, date }) => <li key={id}>
        <a href={`/applications#${id}`}><strong>{name}</strong>
          <span><time dateTime={date}>{formatDate(date)}</time>, {relative(today, date).toLowerCase()}</span></a>
      </li>)}</ul> : <p className="muted">{record.applications.length ? "No unsent application has a deadline recorded."
        : <>No applications tracked yet. <Link href="/applications">Add one</Link></>}</p>}
      {counts.length > 0 && <ul className="overview-counts" aria-label="Applications by status">{counts.map(({ status, count }) =>
        <li key={status}><strong>{count}</strong> {status.toLowerCase()}</li>)}</ul>}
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
      </li></ul>
    </Block>
    {record.applications.length > 0 && <Block title="Documents to prepare">
      {documents.length ? <ul className="overview-tags">{documents.map((document) => <li key={document}>{document}</li>)}</ul>
        : <p className="muted">No required document is waiting. Set requirements inside each application.</p>}
      <p><Link className="standalone" href="/documents" prefetch={false}>Open the checklist</Link></p>
    </Block>}
    <Block title="Bookmarked">
      {saved.length ? <>
        <ul className="overview-list">{saved.slice(0, 4).map(({ href, name }) =>
          <li key={href}><Link href={href} prefetch={false}><strong>{name}</strong></Link></li>)}</ul>
        <p><Link className="standalone" href="/bookmarks" prefetch={false}>All {saved.length} {saved.length === 1 ? "bookmark" : "bookmarks"}</Link></p>
      </> : <p className="muted">Nothing bookmarked yet.</p>}
    </Block>
  </div></section>;
}
