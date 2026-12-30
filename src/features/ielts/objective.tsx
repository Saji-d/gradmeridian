"use client";

import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { dhakaDate } from "@/lib/format-date";
import { playSound } from "@/lib/sound";
import { useStudyRecord } from "./study";
import { drills } from "./objective-drills";

export function ObjectivePractice({ skill }: { skill: keyof typeof drills }) {
  const [index, setIndex] = useState(0);
  const bank = drills[skill];
  return <section className="detail-section workspace-narrow">
    <h2>Short practice exercise</h2>
    <div className="workspace-form workspace-narrow">
      <label>Practice exercise<select value={index} onChange={(event) => setIndex(Number(event.target.value))}>
        {bank.map(({ title, id }, i) => <option key={id} value={i}>{title}</option>)}
      </select></label>
    </div>
    <ObjectiveAttempt key={bank[index].id} skill={skill} drill={bank[index]} />
  </section>;
}

function ObjectiveAttempt({ skill, drill }: { skill: keyof typeof drills; drill: (typeof drills)[keyof typeof drills][number] }) {
  const [answers, setAnswers] = useState<string[]>();
  const [saved, setSaved] = useState(false);
  const [start, setStart] = useState(0);
  const audio = useRef<HTMLAudioElement>(null);
  const checked = useRef(false);
  const { save, status, record } = useStudyRecord();
  const correct = answers?.filter((answer, index) => answer === drill.questions[index].correct).length ?? 0;

  return <form className="workspace-panel workspace-form" onFocus={() => { if (!start) setStart(Date.now()); }} onSubmit={(event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      setAnswers(drill.questions.map((_, index) => String(fields.get(`answer-${index}`))));
      setSaved(false);
      if (!checked.current) {
        checked.current = true;
        audio.current?.pause();
        playSound("complete");
      }
    }}>
      {skill === "listening" ? <>
        <p>Listen to the original script read by a synthetic voice.</p>
        <audio ref={audio} controls preload="none" src={`/ielts/audio/${drill.id}.mp3`} aria-label={`Audio for ${drill.title}`} />
        <details className="speaking-prompt"><summary>Transcript</summary><p>{drill.text}</p></details>
      </> : <div className="speaking-prompt"><h3>Reading passage</h3><p>{drill.text}</p></div>}
      {drill.questions.map(({ prompt, options }, index) => <label key={prompt}>
        {prompt}<select name={`answer-${index}`} defaultValue="" required onChange={() => setAnswers(undefined)}>
          <option value="" disabled>Choose an answer</option>
          {options.map((answer) => <option key={answer}>{answer}</option>)}
        </select>
      </label>)}
      <Button data-silent>Check answers</Button>
      {answers && <>
        <div className="exercise-feedback">
          <p role="status">{correct} out of {drill.questions.length} correct</p>
          <p>Raw result for this practice set.</p>
          <progress aria-label="Correct answers" value={correct} max={drill.questions.length} />
          <ol>{drill.questions.map((question, index) => <li key={question.prompt}>
            <strong>{question.prompt}</strong>
            <p>Your answer: {answers[index]}. Correct answer: {question.correct}.</p>
            <p>{question.explanation}</p>
          </li>)}</ol>
        </div>
        <Button type="button" variant="outline" disabled={!record || saved} onClick={() => {
          const minutes = Math.max(1, Math.min(600, Math.ceil((Date.now() - (start || Date.now())) / 60_000)));
          // Fixed before saving, so a replay after a conflict adds the same session.
          const id = crypto.randomUUID();
          const date = dhakaDate();
          setSaved(save((previous) => ({ ...previous, sessions: [...previous.sessions, {
            id, date, skill, kind: "practice",
            minutes, correct, total: drill.questions.length, notes: drill.title,
          }] })));
        }}>Save result to progress</Button>
        <p role="status">{status}</p>
      </>}
    </form>;
}
