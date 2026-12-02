"use client";

/* eslint-disable @next/next/no-html-link-for-pages -- Native fragment navigation keeps application identifiers in the browser. */

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { LocalBackup, downloadFile, useLocalRecord } from "@/features/workspace/local-record";
import { useStudyRecord } from "@/features/ielts/study";
import { schedule } from "@/features/ielts/study-record";
import { useAccountMode } from "@/features/sync/account";
import { Outreach } from "./outreach";
import { refocus } from "@/features/workspace/unsaved";
import { addDays, daysBetween, dhakaDate, formatDate } from "@/lib/format-date";
import { ApplicationDetail } from "./detail";
import { applicationCsv, applicationIcs } from "./exports";
import { applicationEvents, applicationsSchema, browserApplicationsSchema, documentTypes, dueReminders, emptyApplications, statuses, type ApplicationsRecord } from "./record";

function useApplications() {
  const mode = useAccountMode();
  return useLocalRecord<ApplicationsRecord>("gradmeridian-applications-v1", mode === "browser" ? browserApplicationsSchema : applicationsSchema, emptyApplications);
}

type Page = "applications" | "documents" | "calendar" | "notifications";

function subscribeHash(refresh: () => void) {
  window.addEventListener("hashchange", refresh);
  return () => window.removeEventListener("hashchange", refresh);
}

export function ApplicationsWorkspace({ page, id: legacyId }: { page: Page; id?: string }) {
  const fragment = useSyncExternalStore(subscribeHash, () => window.location.hash.slice(1), () => "");
  const id = legacyId || (page === "applications" && fragment !== "supervisor-outreach" ? fragment : "");
  const storage = useApplications();
  const { record, save } = storage;
  const [filter, setFilter] = useState("");
  const [formError, setFormError] = useState("");
  if (!record) return <p role="status">Loading saved work…</p>;

  const events = page === "calendar" || page === "notifications" ? applicationEvents(record.applications) : [];
  const today = dhakaDate();
  const through = addDays(today, record.reminderDays);
  const reminders = page === "notifications" ? dueReminders(record.applications, today, through) : [];
  const item = record.applications.find((entry) => entry.id === id);
  const visible = record.applications.filter(({ status }) => !filter || status === filter);

  return <div className="workspace-narrow application-workspace">
    <nav className="chips tabs" aria-label="Application workspace">
      {([["Applications", "applications"], ["Documents", "documents"], ["Calendar", "calendar"],
        ["Reminders", "notifications"], ["Shortlists", "bookmarks"]] as const).map(([label, route]) =>
        route === "applications" ? <a key={route} className="chip" href="/applications" aria-current={page === route && !id ? "page" : undefined}>{label}</a>
          : <Link key={route} className="chip" href={`/${route}`} aria-current={page === route ? "page" : undefined}>{label}</Link>)}
    </nav>
    <div className="workspace-body">
    {storage.account && page === "applications" && !id && <p className="workspace-links">
      <a href="#supervisor-outreach">Supervisor outreach and follow-ups</a>
    </p>}
    {page === "applications" && !id && record.applications.length > 0 && <ol className="pipeline" aria-label="Application pipeline">{statuses.map((status) => {
      const count = record.applications.filter((entry) => entry.status === status).length;
      return <li key={status} className={count ? "filled" : undefined}><strong>{count}</strong><span aria-hidden="true">{status}</span>
        <span className="sr-only">in stage {status.toLowerCase()}</span></li>;
    })}</ol>}
    {page === "applications" && (id ? (item
      ? <ApplicationDetail key={item.id} item={item} documents={record.documents} save={save} />
      : <p className="empty">This application is unavailable. <a href="/applications">View applications</a></p>) : <div className="application-board">
      <form className="workspace-panel workspace-form" onSubmit={(event) => {
        event.preventDefault();
        const name = String(new FormData(event.currentTarget).get("name")).trim();
        if (!name) { setFormError("Enter a name for this application."); return; }
        setFormError("");
        const id = crypto.randomUUID();
        if (save((previous) => ({ ...previous, applications: [...previous.applications, {
          id, name, organization: "", status: "Discovered", deadline: "", interview: "", notes: "", interviewNotes: "",
          required: [], tasks: [], history: [{ status: "Discovered", at: new Date().toISOString() }],
        }] }))) window.location.hash = id;
      }}>
        <label>Application name<input name="name" required maxLength={180} /></label>
        {formError && <p role="alert">{formError}</p>}
        <Button>Add application</Button>
      </form>
      <section className="workspace-panel workspace-form">
        <h2>Tracked applications</h2>
        {record.applications.length === 0 ? <p>Add a scholarship, university or programme application to get started.</p> : <>
          <label>Filter by status<select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value="">All statuses</option>{statuses.map((status) => <option key={status}>{status}</option>)}
          </select></label>
          {visible.length === 0 && <p>No applications have this status.</p>}
          <ul className="workspace-event-list">{visible.map(({ id, name, status, deadline }) => <li key={id}>
            <a href={`/applications#${id}`}>{name}</a>
            <small>{status}{deadline && ` · ${formatDate(deadline)}`}</small>
          </li>)}</ul>
          <Button variant="outline" onClick={() => downloadFile("gradmeridian-applications.csv",
            new Blob([applicationCsv(record.applications)], { type: "text/csv;charset=utf-8" }))}>Export CSV</Button>
        </>}
      </section>
    </div>)}
    {page === "documents" && <section className="workspace-panel document-checklist">
      <h2>Reusable checklist</h2>
      <p className="document-progress">
        <progress value={record.documents.length} max={documentTypes.length} aria-label="Documents prepared" />
        <strong>{record.documents.length}</strong> of {documentTypes.length} prepared</p>
      <p>Mark items you have prepared. Set each application’s requirements in its details. For permit and spouse documents, check the destination’s current instructions.</p>
      <p className="workspace-links"><Link href="/family/preparation">Country preparation guides</Link></p>
      <ul className="workspace-event-list">{documentTypes.map((document) => <li key={document}>
        <label><input type="checkbox" checked={record.documents.includes(document)} onChange={(event) => {
          const checked = event.target.checked;
          save((previous) => ({ ...previous, documents: checked ? [...new Set([...previous.documents, document])]
            : previous.documents.filter((item) => item !== document) }));
        }} /> {document}</label>
      </li>)}</ul>
    </section>}
    {page === "calendar" && <MonthStrip today={today} dates={events.map(({ date }) => date)} />}
    {page === "calendar" && <section className="workspace-panel workspace-form">
      <h2>Dated applications and tasks</h2>
      {events.length === 0 ? <p>Add a deadline, interview date or task due date to see it here.</p> : <>
        <EventList events={events} today={today} />
        <Button variant="outline" onClick={() => downloadFile("gradmeridian-calendar.ics",
          new Blob([applicationIcs(record.applications)], { type: "text/calendar;charset=utf-8" }))}>Export calendar</Button>
      </>}
    </section>}
    {page === "notifications" && <div className="reminder-board">
      <form key={record.reminderDays} className="workspace-panel workspace-form" onSubmit={(event) => {
        event.preventDefault();
        const reminderDays = Number(new FormData(event.currentTarget).get("days"));
        save((previous) => ({ ...previous, reminderDays }));
        refocus("save-reminders");
      }}>
        <label>Remind me within this many days<input name="days" type="number" required min={0} max={90} defaultValue={record.reminderDays} /></label>
        <p>Reminders appear here when you open this workspace. You can also import the calendar into an app you use.</p>
        <Button id="save-reminders">Save reminder window</Button>
      </form>
      <section className="workspace-panel">
        <h2>Overdue and upcoming reminders</h2>
        <p>Days are counted from today in Bangladesh (Asia/Dhaka).</p>
        {reminders.length > 0 ? <EventList events={reminders} today={today} /> : <p>No active applications or tasks are due in this window.</p>}
      </section>
      <StudyReminders from={today} through={through} />
    </div>}
    {storage.account && page === "applications" && !id && <Outreach contacts={record.outreach ?? []} save={save} />}
    {storage.account && page === "notifications" && <section className="workspace-panel">
      <h2>Supervisor follow-ups</h2>
      <ul className="workspace-event-list agenda-events">{(record.outreach ?? [])
        .filter(({ followUp, status }) => followUp && followUp <= through && (status === "Contacted" || status === "To contact"))
        .sort((a, b) => a.followUp.localeCompare(b.followUp))
        .map(({ id, name, followUp }) => <li key={id}>
          <Link href="/applications#supervisor-outreach">{name}</Link>
          <time dateTime={followUp}>{formatDate(followUp)}</time>
          <small>{dueLabel(today, followUp)}</small>
        </li>)}</ul>
      <Link href="/applications#supervisor-outreach">Manage supervisor outreach</Link>
    </section>}
    <LocalBackup storage={storage} name="gradmeridian-applications" />
    </div>
  </div>;
}

/** The next six months with the days that carry a saved date. */
function MonthStrip({ today, dates }: { today: string; dates: string[] }) {
  const [year, month] = today.split("-").map(Number);
  const marked = new Set(dates);
  return <ol className="month-strip" aria-hidden="true">{Array.from({ length: 6 }, (_, offset) => {
    const first = new Date(Date.UTC(year, month - 1 + offset, 1));
    const key = first.toISOString().slice(0, 7);
    const days = new Date(Date.UTC(year, month + offset, 0)).getUTCDate();
    const lead = (first.getUTCDay() + 6) % 7;
    return <li key={key}><strong>{first.toLocaleString("en", { month: "long", year: "numeric", timeZone: "UTC" })}</strong>
      <svg viewBox="0 0 140 120">{Array.from({ length: days }, (_, index) => {
        const day = `${key}-${String(index + 1).padStart(2, "0")}`;
        const cell = index + lead;
        const x = (cell % 7) * 20 + 10, y = Math.floor(cell / 7) * 20 + 10;
        return <g key={day} className={marked.has(day) ? "marked" : day === today ? "today" : undefined}>
          <circle cx={x} cy={y} r="8.5" /><text x={x} y={y + 3}>{index + 1}</text></g>;
      })}</svg></li>;
  })}</ol>;
}

function dueLabel(today: string, date: string) {
  const days = daysBetween(today, date);
  if (days === 0) return "Today";
  if (days < 0) return `Past by ${-days} ${days === -1 ? "day" : "days"}`;
  return `In ${days} ${days === 1 ? "day" : "days"}`;
}

function EventList({ events, today }: { events: ReturnType<typeof applicationEvents>; today: string }) {
  return <ul className="workspace-event-list agenda-events">{events.map(({ key, date, name, id }) => <li key={key}>
    <a href={`/applications#${id}`}>{name}</a>
    <time dateTime={date}>{formatDate(date)}</time>
    <small>{dueLabel(today, date)}</small>
  </li>)}</ul>;
}

function StudyReminders({ from, through }: { from: string; through: string }) {
  const { record } = useStudyRecord();
  if (!record?.plan) return null;
  const days = schedule(record.plan).flat().filter(({ date }) =>
    date >= from && date <= through && !record.completed.includes(date));
  return <section className="workspace-panel">
    <h2>Upcoming IELTS study tasks</h2>
    {days.length === 0 ? <p>No remaining study tasks are due in this window.</p> : <ul className="workspace-event-list">
      {days.map(({ date, skill, task }) => <li key={date}>
        <Link href={task === "Timed mock" ? "/ielts/mock-tests" : `/ielts/${skill}`}>{task} · {skill}</Link>
        <time dateTime={date}>{formatDate(date)}</time>
      </li>)}
    </ul>}
  </section>;
}
