"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { useLocalRecord } from "@/features/workspace/local-record";
import { refocus } from "@/features/workspace/unsaved";
import { useUndo } from "@/features/workspace/undo";
import { dhakaDate, formatDate } from "@/lib/format-date";
import { applicationFields, documentTypes, statuses, type Application, type ApplicationsRecord } from "./record";

type Props = {
  item: Application;
  documents: ApplicationsRecord["documents"];
  save: ReturnType<typeof useLocalRecord<ApplicationsRecord>>["save"];
};

export function ApplicationDetail({ item, documents, save }: Props) {
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const router = useRouter();
  const titleRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => { titleRef.current?.focus(); }, [item.id]);
  const undo = useUndo();
  function update(transform: (previous: Application) => Application) {
    return save((previous) => ({ ...previous, applications: previous.applications.map((entry) =>
      entry.id === item.id ? transform(entry) : entry) }));
  }

  function removeTask(task: Application["tasks"][number], index: number) {
    if (!update((previous) => ({ ...previous, tasks: previous.tasks.filter(({ id }) => id !== task.id) }))) return;
    undo.offer({ message: `Task “${task.title}” removed.`, restore: () => update((previous) =>
      previous.tasks.some(({ id }) => id === task.id) ? previous
        : { ...previous, tasks: previous.tasks.toSpliced(index, 0, task) }) });
  }

  return <>
    <h2 ref={titleRef} tabIndex={-1} className="workspace-note">{item.name}</h2>
    <form key={JSON.stringify(applicationFields.parse(item))} className="workspace-panel workspace-form" onSubmit={(event) => {
      event.preventDefault();
      const result = applicationFields.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
      if (!result.success) { setError("Check the application name, dates and field lengths."); return; }
      setError("");
      // Only the fields edited here are saved, so an older view cannot revert another device's changes.
      const shown = applicationFields.parse(item);
      const changed: Partial<typeof shown> = Object.fromEntries(Object.entries(result.data)
        .filter(([field, value]) => shown[field as keyof typeof shown] !== value));
      const at = new Date().toISOString();
      const stored = update((previous) => ({ ...previous, ...changed, history: !changed.status || changed.status === previous.status
        ? previous.history : [...previous.history.slice(-99), { at, status: changed.status }] }));
      setSaved(stored ? "Application saved." : "Could not save. Check browser storage and the record limits.");
      refocus("save-application");
    }}>
      <div className="workspace-grid">
        <label>Application name<input name="name" required maxLength={180} defaultValue={item.name} /></label>
        <label>Organization<input name="organization" maxLength={180} defaultValue={item.organization} /></label>
        <label>Status<select name="status" defaultValue={item.status}>{statuses.map((status) => <option key={status}>{status}</option>)}</select></label>
        <label>Deadline<input name="deadline" type="date" defaultValue={item.deadline} /></label>
        <label>Interview date<input name="interview" type="date" defaultValue={item.interview} /></label>
      </div>
      <label>Notes<textarea name="notes" maxLength={4000} defaultValue={item.notes} /></label>
      <label>Interview preparation<textarea name="interviewNotes" maxLength={4000} defaultValue={item.interviewNotes} /></label>
      {error && <p role="alert">{error}</p>}
      <Button id="save-application">Save application</Button>
    </form>
    {saved && <p className="workspace-notice" role="status">{saved}</p>}
    <section className="workspace-panel">
      <h2>Application tasks</h2>
      <form className="workspace-form" onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;
        const fields = new FormData(form);
        const title = String(fields.get("title")).trim();
        if (!title) return;
        const task = { id: crypto.randomUUID(), title, due: String(fields.get("due")), done: false };
        if (update((previous) => ({ ...previous, tasks: [...previous.tasks, task] }))) form.reset();
      }}>
        <div className="workspace-grid">
          <label>Task name<input name="title" required maxLength={180} pattern=".*\S.*" /></label>
          <label>Task due date<input name="due" type="date" /></label>
        </div>
        <Button>Add task</Button>
      </form>
      {undo.notice}
      <ul className="workspace-event-list">{item.tasks.map((task, index) => <li key={task.id}>
        <label><input type="checkbox" checked={task.done} onChange={(event) => {
          const done = event.target.checked;
          update((previous) => ({ ...previous, tasks: previous.tasks.map((entry) => entry.id === task.id ? { ...entry, done } : entry) }));
        }} /> {task.title}{task.due && ` · ${formatDate(task.due)}`}</label>
        <Button variant="outline" aria-label={`Remove task ${task.title}`} onClick={() => removeTask(task, index)}>Remove</Button>
      </li>)}</ul>
    </section>
    <section className="workspace-panel">
      <h2>Document requirements</h2>
      <p>{item.required.filter((document) => documents.includes(document)).length} of {item.required.length} required items prepared</p>
      <ul className="workspace-event-list">{documentTypes.map((document) => <li key={document}>
        <label><input type="checkbox" checked={item.required.includes(document)} onChange={(event) => {
          const checked = event.target.checked;
          update((previous) => ({ ...previous, required: checked ? [...new Set([...previous.required, document])]
            : previous.required.filter((entry) => entry !== document) }));
        }} /> {document}</label>
        {documents.includes(document) && <small>Prepared</small>}
      </li>)}</ul>
    </section>
    <section className="workspace-panel">
      <h2>Status history</h2>
      <ol className="workspace-event-list">{[...item.history].reverse().map(({ at, status }, index) => <li key={`${at}-${index}`}>
        <time dateTime={at}>{formatDate(dhakaDate(new Date(at)))}</time> · {status}
      </li>)}</ol>
      <Button variant="outline" onClick={() => {
        if (window.confirm("Delete this application and its notes and tasks?")
          && save((previous) => ({ ...previous, applications: previous.applications.filter(({ id }) => id !== item.id) }))) {
          if (window.location.pathname === "/applications") window.location.hash = "";
          else router.push("/applications");
        }
      }}>Delete application</Button>
    </section>
  </>;
}
