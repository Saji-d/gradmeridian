"use client";

import { useState } from "react";
import { useUnsavedWarning } from "@/features/workspace/unsaved";
import { Button } from "@/components/ui/button";
import { LocalBackup } from "@/features/workspace/local-record";
import { useStudyRecord } from "./study";

const prompts = {
  task1: "A fictional campus library recorded 240 weekday and 100 weekend visitors in April, 320 weekday and 160 weekend visitors in May, and 290 weekday and 220 weekend visitors in June. Summarise the main features and make relevant comparisons.",
  task2: "Some universities offer evening courses to make study more accessible. Others prioritise daytime teaching. Discuss both approaches and give your own opinion.",
};

export function WritingPractice() {
  const storage = useStudyRecord();
  const [task, setTask] = useState<keyof typeof prompts>("task1");
  const [saved, setSaved] = useState("");
  const { record, save } = storage;

  return <section className="detail-section workspace-narrow">
    <h2>Writing practice</h2>
    <form key={task} onChange={() => setSaved("")} className="workspace-panel workspace-form" onSubmit={(event) => {
      event.preventDefault();
      if (!record) return;
      const draft = String(new FormData(event.currentTarget).get("draft"));
      const stored = save((previous) => ({ ...previous, drafts: { ...previous.drafts, [task]: draft } }));
      setSaved(stored ? "Draft saved." : "Could not save the draft.");
    }}>
      <label>Practice task<select disabled={!record} value={task} onChange={(event) => {
        const next = event.target.value as keyof typeof prompts;
        const field = event.target.form?.elements.namedItem("draft") as HTMLTextAreaElement | null;
        if (field && field.value !== record?.drafts[task] && !window.confirm("Switch tasks and discard unsaved edits?")) return;
        setTask(next);
      }}><option value="task1">Academic Task 1</option><option value="task2">Academic Task 2</option></select></label>
      <div className="speaking-prompt"><h3>Writing prompt</h3><p>{prompts[task]}</p></div>
      <Draft initial={record?.drafts[task] ?? ""} target={task === "task1" ? 150 : 250} disabled={!record} />
      <Button disabled={!record}>Save draft</Button>
      {saved && <p role="status">{saved}</p>}
    </form>
    <LocalBackup storage={storage} name="gradmeridian-ielts" />
  </section>;
}

function Draft({ initial, target, disabled }: { initial: string; target: number; disabled: boolean }) {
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
    <label>Your draft<textarea disabled={disabled} rows={12} maxLength={16000} name="draft" value={text} onChange={(event) => setText(event.target.value)} aria-describedby="word-count" /></label>
    <div className="writing-progress">
      <p id="word-count">{count} words · minimum practice target {target}</p>
      <progress aria-label="Words toward the practice target" value={Math.min(count, target)} max={target} />
    </div>
  </>;
}
