"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { dhakaDate } from "@/lib/format-date";
import { useUnsavedWarning } from "@/features/workspace/unsaved";
import { useStudyRecord } from "./study";

function MockTimer({ minutes, children }: { minutes: number; children: (elapsedMinutes: number) => ReactNode }) {
  const [deadline, setDeadline] = useState(0);
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    if (!deadline) return;
    const interval = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) window.clearInterval(interval);
    }, 250);
    return () => window.clearInterval(interval);
  }, [deadline]);

  return <>
    {!deadline && <Button type="button" onClick={() => {
      setDeadline(Date.now() + minutes * 60_000);
      setRemaining(minutes * 60);
    }}>Start {minutes}-minute timer</Button>}
    {deadline > 0 && <>
      <p role="timer" aria-label="Time remaining">
        {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}
      </p>
      {!remaining && <p role="status">Time is up. Review your response and log the practice.</p>}
      {children(Math.max(1, Math.ceil((minutes * 60 - remaining) / 60)))}
    </>}
  </>;
}

const writingTasks = [
  {
    id: "mock-writing-report",
    title: "Task 1 · Student travel",
    prompt: "The table shows how 1,000 students travelled to a fictional college in each of two years. Summarise the main features and make relevant comparisons.",
    target: 150,
  },
  {
    id: "mock-writing-essay",
    title: "Task 2 · Public study spaces",
    prompt: "Some people think local governments should fund quiet study spaces for adults. Others believe that money should go to services that more residents use. Discuss both views and give your own opinion. Support your answer with reasons and relevant examples.",
    target: 250,
  },
] as const;

function WritingMock() {
  const { record, save, status } = useStudyRecord();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [logged, setLogged] = useState(false);
  const dirty = writingTasks.some(({ id }) => drafts[id] !== undefined && drafts[id] !== (record?.drafts[id] ?? ""));
  useUnsavedWarning(dirty);

  return <>
    <p>Allow about 20 minutes for Task 1 and 40 for Task 2. Keep both responses open for the full session.</p>
    <MockTimer minutes={60}>{(minutes) => <>
      <form className="workspace-form" onSubmit={(event) => {
        event.preventDefault();
        if (save((previous) => ({ ...previous, drafts: { ...previous.drafts, ...drafts } }))) setDrafts({});
      }}>
        {writingTasks.map(({ id, title, prompt, target }) => {
          const draft = drafts[id] ?? record?.drafts[id] ?? "";
          const words = draft.trim() ? draft.trim().split(/\s+/).length : 0;
          return <div key={id} className="workspace-form">
            <h3>{title}</h3>
            <p>{prompt}</p>
            {id === "mock-writing-report" && <table>
              <caption>Students by travel mode</caption>
              <thead><tr><th scope="col">Mode</th><th scope="col">2020</th><th scope="col">2025</th></tr></thead>
              <tbody>
                <tr><th scope="row">Car</th><td>460</td><td>320</td></tr>
                <tr><th scope="row">Bus</th><td>300</td><td>340</td></tr>
                <tr><th scope="row">Walking</th><td>160</td><td>190</td></tr>
                <tr><th scope="row">Cycling</th><td>80</td><td>150</td></tr>
              </tbody>
            </table>}
            <label>{title} response<textarea rows={8} maxLength={16000} disabled={!record}
              value={draft} onChange={(event) => setDrafts({ ...drafts, [id]: event.target.value })} /></label>
            <p>{words} words · minimum {target}</p>
          </div>;
        })}
        <Button disabled={!record || !dirty}>Save mock drafts</Button>
        <p role="status">{status}</p>
      </form>
      <details>
        <summary>Review both responses</summary>
        <p>Task 1: Bus became the most common mode, ahead of car. Car use fell by 140 while the other three counts rose. Cycling had the largest increase, up by 70. Verify each number and keep your overview separate from the details.</p>
        <p>Task 2: Check that you explain a case for each use of public money and give your own view. If your position depends on local demand, explain how the government could judge it.</p>
      </details>
      <Button type="button" variant="outline" disabled={dirty || logged || !writingTasks.every(({ id }) => record?.drafts[id]?.trim())}
        onClick={() => {
          const id = crypto.randomUUID();
          const date = dhakaDate();
          setLogged(save((previous) => ({ ...previous, sessions: [...previous.sessions, {
            id, date, skill: "writing", kind: "self-assessment", minutes, notes: "Unofficial Academic Writing mock",
          }] })));
        }}>Log Writing mock</Button>
      {logged && <p role="status">Writing mock added to progress.</p>}
    </>}</MockTimer>
  </>;
}

function SpeakingMock() {
  const { record, save, status } = useStudyRecord();
  const [logged, setLogged] = useState(false);
  return <>
    <p>Ask a partner to read the questions and keep the interview to 11–14 minutes. The partner can see the prompts after starting the timer.</p>
    <MockTimer minutes={14}>{(minutes) => <>
      <h3>Part 1 · Routines and places (4–5 minutes)</h3>
      <ul>
        <li>What do you usually do on a free morning?</li>
        <li>How often do you change your daily routine?</li>
        <li>Where do you go when you need a quiet place?</li>
        <li>What makes that place useful to you?</li>
      </ul>
      <h3>Part 2 · Describe a useful shared space (3–4 minutes)</h3>
      <p>Give the candidate one minute to prepare and up to two minutes to speak. Ask them to say where it is, who uses it, what people do there and why the space is useful. Follow up by asking if they would change anything about it.</p>
      <h3>Part 3 · Shared spaces (4–5 minutes)</h3>
      <ul>
        <li>Why do some shared spaces attract more people than others?</li>
        <li>How should a city decide which areas need a new public space?</li>
        <li>How might those decisions change as more people work from home?</li>
        <li>When might local businesses be better placed than governments to run these spaces?</li>
      </ul>
      <details><summary>Review the interview</summary>
        <p>Listen for direct answers and relevant detail. In Part 3, identify one claim the speaker explained with a reason and one claim that needs evidence or an example.</p>
      </details>
      <Button type="button" variant="outline" disabled={!record || logged}
        onClick={() => {
          const id = crypto.randomUUID();
          const date = dhakaDate();
          setLogged(save((previous) => ({ ...previous, sessions: [...previous.sessions, {
            id, date, skill: "speaking", kind: "self-assessment", minutes, notes: "Unofficial Speaking mock",
          }] })));
        }}>Log Speaking mock</Button>
      <p role="status">{logged ? "Speaking mock added to progress." : status}</p>
    </>}</MockTimer>
  </>;
}

export function TimedMocks() {
  return <section className="detail-section workspace-narrow">
    <h2>GradMeridian timed practice</h2>
    <p>Original, unofficial mock sections for Academic Writing and Speaking. Use the official provider links for full Listening and Reading practice.</p>
    <details className="workspace-panel"><summary>Academic Writing mock · 60 minutes</summary><WritingMock /></details>
    <details className="workspace-panel"><summary>Speaking mock · 11–14 minutes</summary><SpeakingMock /></details>
  </section>;
}
