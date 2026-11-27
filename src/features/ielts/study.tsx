"use client";

import Link from "next/link";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { LocalBackup, useLocalRecord } from "@/features/workspace/local-record";
import { refocus } from "@/features/workspace/unsaved";
import { useUndo } from "@/features/workspace/undo";
import { ShowMore } from "@/components/show-more";
import { dhakaDate, formatDate } from "@/lib/format-date";

import { emptyStudy, planSchema, schedule, skills, studySchema } from "./study-record";

function humanize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function useStudyRecord() {
  return useLocalRecord("gradmeridian-ielts-v1", studySchema, emptyStudy);
}

export function StudyWorkspace({ page }: { page: "plan" | "progress" }) {
  const storage = useStudyRecord();
  const { record, save } = storage;
  const undo = useUndo();
  if (!record) return <p role="status">Loading saved work…</p>;
  const { plan, sessions, completed } = record;
  const totals = skills.map((skill) => {
    const matching = sessions.filter((entry) => entry.skill === skill);
    return { skill, minutes: matching.reduce((sum, entry) => sum + entry.minutes, 0),
      correct: matching.reduce((sum, entry) => sum + (entry.correct ?? 0), 0),
      total: matching.reduce((sum, entry) => sum + (entry.total ?? 0), 0) };
  });
  const measured = totals.filter(({ total }) => total > 0);
  const priority = [...measured].sort((a, b) => a.correct / a.total - b.correct / b.total)[0]?.skill;

  function removeSession(session: (typeof sessions)[number]) {
    const index = sessions.findIndex(({ id }) => id === session.id);
    if (!save((previous) => ({ ...previous, sessions: previous.sessions.filter(({ id }) => id !== session.id) }))) return;
    undo.offer({ message: `${humanize(session.skill)} session of ${formatDate(session.date)} removed.`, restore: () =>
      save((previous) => previous.sessions.some(({ id }) => id === session.id) ? previous
        : { ...previous, sessions: previous.sessions.toSpliced(index, 0, session) }) });
  }

  function savePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const result = planSchema.safeParse({
      start: fields.get("start"), exam: fields.get("exam"), weakest: fields.get("weakest"),
      weeks: Number(fields.get("weeks")), minutes: Number(fields.get("minutes")),
      days: Number(fields.get("days")), target: Number(fields.get("target")),
    });
    if (result.success) save((previous) => ({ ...previous, plan: result.data,
      completed: previous.plan?.start === result.data.start ? previous.completed : [] }));
    refocus("save-plan");
  }

  function logSession(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const number = (name: string) => fields.get(name) === "" ? undefined : Number(fields.get(name));
    const result = studySchema.shape.sessions.element.safeParse({
      id: crypto.randomUUID(), date: fields.get("date"), skill: fields.get("skill"),
      minutes: number("minutes"), kind: fields.get("kind"), band: number("band"),
      correct: number("correct"), total: number("total"), notes: fields.get("notes"),
    });
    if (!result.success) {
      const correct = form.elements.namedItem("correct") as HTMLInputElement;
      correct.setCustomValidity("Enter both accuracy counts and keep correct answers at or below the total.");
      correct.reportValidity();
      correct.setCustomValidity("");
      return;
    }
    if (save((previous) => ({ ...previous, sessions: [...previous.sessions, result.data] }))) form.reset();
  }

  return <div className="workspace-narrow study-workspace">
    <nav className="chips tabs" aria-label="IELTS study workspace">
      <Link className="chip" href="/ielts/study-plan" aria-current={page === "plan" ? "page" : undefined}>Study plan</Link>
      <Link className="chip" href="/ielts/progress" aria-current={page === "progress" ? "page" : undefined}>Practice history</Link>
    </nav>
    {page === "plan" ? <>
      <form key={JSON.stringify(plan)} onSubmit={savePlan} className="workspace-panel workspace-form">
        <div className="workspace-grid">
          <label>Start date<input name="start" type="date" required defaultValue={plan?.start ?? dhakaDate()} /></label>
          <label>Exam date<input name="exam" type="date" defaultValue={plan?.exam} /></label>
          <label>Weeks<input name="weeks" type="number" list="plan-lengths" required min="1" max="24" defaultValue={plan?.weeks ?? 4} /></label>
          <datalist id="plan-lengths">{[4, 6, 8, 12].map((weeks) => <option key={weeks} value={weeks} />)}</datalist>
          <label>Study days per week<input name="days" type="number" required min="1" max="7" defaultValue={plan?.days ?? 4} /></label>
          <label>Minutes per day<input name="minutes" type="number" required min="5" max="240" defaultValue={plan?.minutes ?? 30} /></label>
          <label>Target band<input name="target" type="number" required min="0" max="9" step=".5" defaultValue={plan?.target} /></label>
          <label>Priority skill<select name="weakest" defaultValue={plan?.weakest}>{skills.map((skill) => <option key={skill} value={skill}>{humanize(skill)}</option>)}</select></label>
        </div>
        <Button id="save-plan">Save plan</Button>
      </form>
      {priority && <p className="workspace-notice">Based on logged accuracy, spend your next review on {priority}.</p>}
      {plan && schedule(plan).map((days, index) => days.length > 0 && <details key={index} className="workspace-panel" open={index === 0}>
        <summary>Week {index + 1} · {days.filter(({ date }) => completed.includes(date)).length} of {days.length} complete</summary>
        <progress className="study-progress" aria-label={`Week ${index + 1} progress`} max={days.length} value={days.filter(({ date }) => completed.includes(date)).length} />
        <ul className="workspace-event-list">{days.map(({ date, skill, task }) => <li key={date}>
          <label className="workspace-check"><input type="checkbox" checked={completed.includes(date)} onChange={(event) => {
            const checked = event.target.checked;
            save((previous) => ({ ...previous, completed: checked
              ? [...new Set([...previous.completed, date])] : previous.completed.filter((value) => value !== date) }));
          }} /> {formatDate(date)} · {task} · {plan.minutes} min</label> <Link href={task === "Timed mock" ? "/ielts/mock-tests" : `/ielts/${skill}`}>{humanize(skill)}</Link>
        </li>)}</ul>
      </details>)}
      {plan?.exam && plan.exam <= plan.start && <p className="workspace-notice">Use an exam date after your start date to schedule practice.</p>}
    </> : <div className="progress-board">
      <form onSubmit={logSession} className="workspace-panel workspace-form">
        <h2>Log a session</h2>
        <div className="workspace-grid">
          <label>Date<input name="date" type="date" required defaultValue={dhakaDate()} /></label>
          <label>Skill<select name="skill">{skills.map((skill) => <option key={skill} value={skill}>{humanize(skill)}</option>)}</select></label>
          <label>Minutes<input name="minutes" type="number" min="1" max="600" required /></label>
          <label>Result type<select name="kind">{["practice", "self-assessment", "external mock", "official result"].map((kind) =>
            <option key={kind} value={kind}>{humanize(kind)}</option>)}</select></label>
          <label>Reported band<input name="band" type="number" min="0" max="9" step=".5" /></label>
          <label>Correct answers<input name="correct" type="number" min="0" max="40" /></label>
          <label>Total questions<input name="total" type="number" min="1" max="40" /></label>
        </div>
        <label>Provider or review notes<textarea name="notes" maxLength={2000} /></label>
        <Button>Save session</Button>
      </form>
      <section className="workspace-panel"><h2>Practice by skill</h2>
        <ul className="workspace-event-list">{totals.map(({ skill, minutes, correct, total }) => <li key={skill}>{humanize(skill)} · {minutes} min
          {total > 0 && <> · {correct}/{total} correct <meter min={0} max={total} value={correct} aria-label={`${skill} accuracy`} /></>}</li>)}</ul>
      </section>
      <section className="workspace-panel progress-history"><h2>Session history</h2>
        {sessions.length === 0 && <p>Log your first practice session to start tracking your work.</p>}
        {undo.notice}
        <ShowMore noun="sessions" step={5}>{[...sessions].sort((a, b) => b.date.localeCompare(a.date)).map((entry) => <article className="session" key={entry.id}>
          <h3>{humanize(entry.skill)} · {formatDate(entry.date)}</h3>
          <p>{humanize(entry.kind)} · {entry.minutes} min{entry.band !== undefined && ` · Band ${entry.band}`}</p>
          <p className="workspace-note">{entry.notes}</p>
          <Button variant="outline" aria-label={`Remove session: ${entry.skill}, ${formatDate(entry.date)}`}
            onClick={() => removeSession(entry)}>Remove session</Button>
        </article>)}</ShowMore>
      </section>
    </div>}
    <LocalBackup storage={storage} name="gradmeridian-ielts" />
  </div>;
}
