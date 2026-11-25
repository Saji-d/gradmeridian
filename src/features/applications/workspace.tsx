"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { LocalBackup, downloadFile, useLocalRecord } from "@/features/workspace/local-record";
import { formatDate } from "@/lib/format-date";
import { ApplicationDetail } from "./detail";
import { applicationCsv, applicationIcs } from "./exports";
import { applicationEvents, applicationsSchema, documentTypes, emptyApplications, statuses } from "./record";

function useApplications() {
  return useLocalRecord("gradmeridian-applications-v1", applicationsSchema, emptyApplications);
}

type Page = "applications" | "documents" | "calendar" | "notifications";

export function ApplicationsWorkspace({ page, id }: { page: Page; id?: string }) {
  const storage = useApplications();
  const { record, save } = storage;
  const [filter, setFilter] = useState("");
  const [formError, setFormError] = useState("");
  const router = useRouter();
  if (!record) return <p role="status">Loading browser data…</p>;

  const events = applicationEvents(record.applications);
  const today = new Date();
  const localDay = (value: Date) =>
    new Date(value.getTime() - value.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const through = new Date(today.getFullYear(), today.getMonth(), today.getDate() + record.reminderDays);
  const reminders = events.filter(({ date, id }) => {
    const application = record.applications.find((item) => item.id === id);
    return date >= localDay(today) && date <= localDay(through)
      && application && !["Accepted", "Rejected", "Withdrawn"].includes(application.status);
  });
  const item = record.applications.find((entry) => entry.id === id);
  const visible = record.applications.filter(({ status }) => !filter || status === filter);

  return <div className="workspace-narrow">
    <nav className="workspace-links" aria-label="Application workspace">
      {([["Applications", "applications"], ["Documents", "documents"], ["Calendar", "calendar"],
        ["Reminders", "notifications"], ["Shortlists", "bookmarks"]] as const).map(([label, route]) =>
        <Link key={route} href={`/${route}`} aria-current={page === route && !id ? "page" : undefined}>{label}</Link>)}
    </nav>
    {page === "applications" && (id ? (item
      ? <ApplicationDetail key={item.id} item={item} documents={record.documents} save={save} />
      : <p className="empty">This application is unavailable in this browser. <Link href="/applications">View applications</Link></p>) : <>
      <form className="workspace-panel workspace-form" onSubmit={(event) => {
        event.preventDefault();
        const name = String(new FormData(event.currentTarget).get("name")).trim();
        if (!name) { setFormError("Enter a name for this application."); return; }
        setFormError("");
        const id = crypto.randomUUID();
        if (save((previous) => ({ ...previous, applications: [...previous.applications, {
          id, name, organization: "", status: "Discovered", deadline: "", interview: "", notes: "", interviewNotes: "",
          required: [], tasks: [], history: [{ status: "Discovered", at: new Date().toISOString() }],
        }] }))) router.push(`/applications/${id}`);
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
            <Link href={`/applications/${id}`}>{name}</Link>
            <small>{status}{deadline && ` · ${formatDate(deadline)}`}</small>
          </li>)}</ul>
          <Button variant="outline" onClick={() => downloadFile("gradmeridian-applications.csv",
            new Blob([applicationCsv(record.applications)], { type: "text/csv;charset=utf-8" }))}>Export CSV</Button>
        </>}
      </section>
    </>)}
    {page === "documents" && <section className="workspace-panel">
      <h2>Reusable checklist</h2>
      <p>Mark items you have prepared. Set each application’s requirements in its details.</p>
      <ul className="workspace-event-list">{documentTypes.map((document) => <li key={document}>
        <label><input type="checkbox" checked={record.documents.includes(document)} onChange={(event) => {
          const checked = event.target.checked;
          save((previous) => ({ ...previous, documents: checked ? [...new Set([...previous.documents, document])]
            : previous.documents.filter((item) => item !== document) }));
        }} /> {document}</label>
      </li>)}</ul>
    </section>}
    {page === "calendar" && <section className="workspace-panel workspace-form">
      <h2>Dated applications and tasks</h2>
      {events.length === 0 ? <p>Add a deadline, interview date or task due date to see it here.</p> : <>
        <EventList events={events} />
        <Button variant="outline" onClick={() => downloadFile("gradmeridian-calendar.ics",
          new Blob([applicationIcs(record.applications)], { type: "text/calendar;charset=utf-8" }))}>Export calendar</Button>
      </>}
    </section>}
    {page === "notifications" && <>
      <form key={record.reminderDays} className="workspace-panel workspace-form" onSubmit={(event) => {
        event.preventDefault();
        const reminderDays = Number(new FormData(event.currentTarget).get("days"));
        save((previous) => ({ ...previous, reminderDays }));
      }}>
        <label>Remind me within this many days<input name="days" type="number" required min={0} max={90} defaultValue={record.reminderDays} /></label>
        <p>Reminders appear here when you open this workspace. You can also import the calendar into an app you use.</p>
        <Button>Save reminder window</Button>
      </form>
      <section className="workspace-panel">
        <h2>Upcoming reminders</h2>
        {reminders.length > 0 ? <EventList events={reminders} /> : <p>No active applications or tasks are due in this window.</p>}
      </section>
    </>}
    <LocalBackup storage={storage} name="gradmeridian-applications" />
  </div>;
}

function EventList({ events }: { events: ReturnType<typeof applicationEvents> }) {
  return <ul className="workspace-event-list">{events.map(({ key, date, name, id }) => <li key={key}>
    <Link href={`/applications/${id}`}>{name}</Link>
    <time dateTime={date}>{formatDate(date)}</time>
  </li>)}</ul>;
}
