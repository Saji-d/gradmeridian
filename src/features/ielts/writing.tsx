"use client";

import { useState } from "react";
import { useUnsavedWarning } from "@/features/workspace/unsaved";
import { dhakaDate } from "@/lib/format-date";
import { Button } from "@/components/ui/button";
import { LocalBackup } from "@/features/workspace/local-record";
import { useStudyRecord } from "./study";

const prompts = {
  task1: {
    title: "Academic Task 1 · Library visitors", target: 150,
    prompt: "A fictional campus library recorded 240 weekday and 100 weekend visitors in April, 320 weekday and 160 weekend visitors in May, and 290 weekday and 220 weekend visitors in June. Summarise the main features and make relevant comparisons.",
  },
  task2: {
    title: "Academic Task 2 · Evening classes", target: 250,
    prompt: "Some universities offer evening courses to make study more accessible. Others prioritise daytime teaching. Discuss both approaches and give your own opinion.",
  },
  "task1-energy": {
    title: "Academic Task 1 · Campus electricity", target: 150,
    prompt: "Two fictional halls used the following electricity in January, April and July. Cedar Hall used 18, 13 and 10 megawatt-hours. Rowan Hall used 12, 11 and 14 megawatt-hours. Summarise the main features and compare the halls.",
  },
  "task2-transport": {
    title: "Academic Task 2 · Campus travel", target: 250,
    prompt: "A university is deciding whether to spend its transport budget on a shuttle bus or on safer walking and cycling routes. What are the advantages of each option, and which should it prioritise?",
  },
};

export function WritingPractice() {
  const storage = useStudyRecord();
  const [task, setTask] = useState<keyof typeof prompts>("task1");
  const [saved, setSaved] = useState("");
  const [start, setStart] = useState(0);
  const [edited, setEdited] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [logged, setLogged] = useState(false);
  const { record, save } = storage;
  const exercise = prompts[task];

  return <section className="detail-section workspace-narrow">
    <h2>Writing practice</h2>
    <form key={task} className="workspace-panel workspace-form" onSubmit={(event) => {
      event.preventDefault();
      if (!record) return;
      const draft = String(new FormData(event.currentTarget).get("draft"));
      const stored = save((previous) => ({ ...previous, drafts: { ...previous.drafts, [task]: draft } }));
      if (stored) setEdited(false);
      setSaved(stored ? "Draft saved." : "Could not save the draft.");
    }}>
      <label>Practice task<select disabled={!record} value={task} onChange={(event) => {
        const next = event.target.value as keyof typeof prompts;
        const field = event.target.form?.elements.namedItem("draft") as HTMLTextAreaElement | null;
        if (field && field.value !== (record?.drafts[task] ?? "") && !window.confirm("Switch tasks and discard unsaved edits?")) return;
        setTask(next);
        setEdited(false);
        setSaved("");
        setReviewed(false);
        setLogged(false);
        setStart(0);
      }}>{Object.entries(prompts).map(([key, { title }]) => <option key={key} value={key}>{title}</option>)}</select></label>
      <div className="speaking-prompt"><h3>Writing prompt</h3><p>{exercise.prompt}</p></div>
      <Draft initial={record?.drafts[task] ?? ""} target={exercise.target} disabled={!record} onEdit={() => {
        if (!start) setStart(Date.now());
        setEdited(true);
        setSaved("");
        setReviewed(false);
        setLogged(false);
      }} />
      <Button disabled={!record}>Save draft</Button>
      {saved && <p role="status">{saved}</p>}
      <fieldset>
        <legend>Self-review</legend>
        <p>{exercise.target === 150
          ? "Check that your overview captures the main changes and that each comparison uses the right figures and units."
          : "Check that you addressed both options, explained your position and developed each paragraph with a reason or example."}</p>
        <label className="workspace-check"><input type="checkbox" checked={reviewed} onChange={(event) => setReviewed(event.target.checked)} />
          I reviewed my saved response
        </label>
        <Button type="button" variant="outline" disabled={edited || !record?.drafts[task]?.trim() || !reviewed || logged}
          onClick={() => {
            const id = crypto.randomUUID();
            const date = dhakaDate();
            const minutes = Math.max(1, Math.min(600, Math.ceil((Date.now() - (start || Date.now())) / 60_000)));
            setLogged(save((previous) => ({ ...previous, sessions: [...previous.sessions, {
              id, date, skill: "writing", kind: "self-assessment", minutes, notes: exercise.title,
            }] })));
          }}>Log writing review</Button>
        {logged && <p role="status">Writing review added to progress.</p>}
      </fieldset>
    </form>
    <LocalBackup storage={storage} name="gradmeridian-ielts" />
  </section>;
}

function Draft({ initial, target, disabled, onEdit }: { initial: string; target: number; disabled: boolean; onEdit: () => void }) {
  const [text, setText] = useState(initial);
  const [loaded, setLoaded] = useState(initial);
  if (loaded !== initial) {
    // The stored draft changed: it was saved, restored or edited in another tab.
    setLoaded(initial);
    setText(initial);
  }
  useUnsavedWarning(text !== initial);
  const count = text.trim() ? text.trim().split(/\s+/).length : 0;
  return <>
    <label>Your draft<textarea disabled={disabled} rows={12} maxLength={16000} name="draft" value={text} onChange={(event) => { setText(event.target.value); onEdit(); }} aria-describedby="word-count" /></label>
    <div className="writing-progress">
      <p id="word-count">{count} words · minimum practice target {target}</p>
      <progress aria-label="Words toward the practice target" value={Math.min(count, target)} max={target} />
    </div>
  </>;
}
