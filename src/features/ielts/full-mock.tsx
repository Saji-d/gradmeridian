"use client";

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { dhakaDate } from "@/lib/format-date";
import { playSound } from "@/lib/sound";
import { useUnsavedWarning } from "@/features/workspace/unsaved";
import { acceptsAnswer, type FullMock } from "./full-mock-data";
import { useStudyRecord } from "./study";

function MockClock({ deadline, expire }: { deadline: number; expire: () => void }) {
  const [remaining, setRemaining] = useState(() => Math.max(0, Math.ceil((deadline - Date.now()) / 1000)));

  const onExpire = useEffectEvent(expire);
  useEffect(() => {
    const interval = window.setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setRemaining(seconds);
      if (!seconds) {
        window.clearInterval(interval);
        onExpire();
      }
    }, 250);
    return () => window.clearInterval(interval);
  }, [deadline]);

  return <p role="timer" aria-label="Time remaining">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, "0")}</p>;
}

export function FullMockAttempt({ mock }: { mock: FullMock }) {
  const labels = mock.skill === "reading" ? "Passage" : "Part";
  const title = mock.skill === "reading" ? "Academic Reading" : "Listening";
  const questions = mock.sections.flatMap(({ groups }) => groups.flatMap(({ questions }) => questions));
  const [responses, setResponses] = useState<string[]>([]);
  const [part, setPart] = useState(0);
  const [audioPart, setAudioPart] = useState(1);
  const [start, setStart] = useState(0);
  const [finish, setFinish] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const submitted = useRef(false);
  const partHeading = useRef<HTMLHeadingElement>(null);
  const resultHeading = useRef<HTMLHeadingElement>(null);
  const submitHeading = useRef<HTMLHeadingElement>(null);
  const { record, save, status } = useStudyRecord();
  const deadline = start + mock.minutes * 60_000;
  const current = mock.sections[part];
  const offset = mock.sections.slice(0, part).reduce((count, { groups }) =>
    count + groups.reduce((size, group) => size + group.questions.length, 0), 0);
  const answered = responses.filter((value) => value?.trim()).length;
  const correct = finish ? questions.filter((item, index) => acceptsAnswer(item, responses[index] ?? "")).length : 0;
  useUnsavedWarning(Boolean(start && !saved));

  async function begin() {
    setError("");
    if (audio.current) {
      setStarting(true);
      try {
        audio.current.currentTime = 0;
        await audio.current.play();
      } catch {
        setError("The recording could not play. Check your connection and try again.");
        return;
      } finally {
        setStarting(false);
      }
    }
    setStart(Date.now());
    requestAnimationFrame(() => submitHeading.current?.focus());
  }

  function submit() {
    if (submitted.current) return;
    submitted.current = true;
    audio.current?.pause();
    const now = Date.now();
    setFinish(Math.min(deadline, now));
    setTimedOut(now >= deadline);
    playSound("complete");
    requestAnimationFrame(() => resultHeading.current?.focus());
  }

  function reset() {
    submitted.current = false;
    setStart(0);
    setFinish(0);
    setPart(0);
    setAudioPart(1);
    setResponses([]);
    setSaved(false);
  }

  return <section className={mock.audio ? "detail-section workspace-narrow" : "detail-section"}>
    {mock.audio && <audio ref={audio} preload="none" src={mock.audio}
      onError={() => setError("The recording could not load. Check your connection and try again.")}
      onTimeUpdate={(event) => {
        const time = event.currentTarget.currentTime;
        const index = mock.partStarts?.findLastIndex((startTime) => startTime <= time) ?? 0;
        setAudioPart(Math.max(1, index + 1));
      }} />}
    {!start && <div className="workspace-panel workspace-form">
      <p>{mock.audio
        ? "The original synthetic recording plays once and includes time to read questions and check answers. Use the part buttons to keep up. Check your volume before starting."
        : "Use the passage buttons to move through the three passages. You can change answers until you submit or the timer expires."}</p>
      <Button type="button" onClick={begin} disabled={starting}>{starting ? "Loading recording…" : `Start ${mock.minutes}-minute mock`}</Button>
      {error && <p role="alert">{error}</p>}
    </div>}
    {start > 0 && !finish && <>
      <h2 ref={submitHeading} tabIndex={-1}>Mock in progress</h2>
      <MockClock deadline={deadline} expire={submit} />
      {mock.audio && <p>Recording · Part {audioPart} of {mock.sections.length}</p>}
      {error && <p role="alert">{error}</p>}
      <p>{answered} of {questions.length} answered</p>
      <nav className="chips" aria-label={`${labels} navigation`}>
        {mock.sections.map(({ title }, index) => <Button key={title} type="button" variant={part === index ? "default" : "outline"}
          aria-current={part === index ? "step" : undefined} onClick={() => {
            setPart(index);
            requestAnimationFrame(() => partHeading.current?.focus());
          }}>{labels} {index + 1}</Button>)}
      </nav>
      <section className="workspace-panel workspace-form" aria-labelledby="mock-part">
        <h3 id="mock-part" tabIndex={-1} ref={partHeading}>{labels} {part + 1} · {current.title}</h3>
        {!mock.audio && <p className="workspace-links"><a href="#mock-questions">Go to questions</a></p>}
        <div className={mock.audio ? "workspace-form" : "practical-layout"}>
          {!mock.audio && <div id="mock-passage" className="workspace-form">
            {current.text.map((paragraph, index) => <p key={paragraph}>
              <strong>{String.fromCharCode(65 + index)}. </strong>{paragraph}
            </p>)}
          </div>}
          <div id="mock-questions" className="workspace-form">
            {!mock.audio && <p className="workspace-links"><a href="#mock-passage">Back to passage</a></p>}
            {current.groups.map(({ instructions, questions, options }, groupIndex) => {
              const first = offset + current.groups.slice(0, groupIndex).reduce((count, group) => count + group.questions.length, 0);
              return <section key={first} className="workspace-form">
                <h4>Questions {first + 1}–{first + questions.length}</h4>
                <p>{instructions}</p>
                {questions.map(({ prompt, options: separateOptions }, index) => {
                  const position = first + index;
                  const choices = separateOptions ?? options;
                  const value = responses[position] ?? "";
                  const change = (answer: string) => {
                    if (Date.now() >= deadline) { submit(); return; }
                    setResponses((previous) => {
                      const next = [...previous];
                      next[position] = answer;
                      return next;
                    });
                  };
                  return <label key={position}>
                    {position + 1}. {prompt}
                    {choices
                      ? <select value={value} onChange={(event) => change(event.target.value)}>
                        <option value="">Choose an answer</option>
                        {choices.map((choice) => <option key={choice}>{choice}</option>)}
                      </select>
                      : <input type="text" autoComplete="off" spellCheck={false} maxLength={120}
                        value={value} onChange={(event) => change(event.target.value)} />}
                  </label>;
                })}
              </section>;
            })}
            <Button type="button" data-silent onClick={submit}>Submit answers</Button>
          </div>
        </div>
      </section>
    </>}
    {finish > 0 && <section className="workspace-panel workspace-form">
      <h2 ref={resultHeading} tabIndex={-1}>Review your answers</h2>
      <p role="status">{timedOut ? "Time is up. " : ""}{correct} out of {questions.length} correct.</p>
      <p>Each correct answer earns one mark. This practice result is a raw score.</p>
      <Button type="button" disabled={!record || saved} onClick={() => {
        const id = crypto.randomUUID();
        const date = dhakaDate();
        const minutes = Math.max(1, Math.ceil((finish - start) / 60_000));
        setSaved(save((previous) => ({ ...previous, sessions: [...previous.sessions, {
          id, date, minutes, skill: mock.skill, kind: "practice", correct, total: questions.length, notes: `Unofficial ${title} mock`,
        }] })));
      }}>Save result to progress</Button>
      <p role="status">{saved ? "Result added to progress." : status}</p>
      {saved && <Link className="standalone" href="/ielts/progress">View IELTS progress</Link>}
      {mock.audio && <audio controls preload="none" src={mock.audio} aria-label="Replay the listening mock recording" />}
      {mock.sections.map(({ title, text, groups }, sectionIndex) => {
        const first = mock.sections.slice(0, sectionIndex).flatMap(({ groups }) => groups.flatMap(({ questions }) => questions)).length;
        return <details key={title}>
          <summary>{labels} {sectionIndex + 1} · {title} · Answer explanations</summary>
          <details><summary>{mock.audio ? "Transcript" : "Passage"}</summary>
            {text.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
          </details>
          <ol start={first + 1}>{groups.flatMap(({ questions }) => questions).map((item, index) => {
            const answer = responses[first + index]?.trim();
            return <li key={item.prompt}>
              <strong>{item.prompt}</strong>
              <p>Your answer: {answer || "Unanswered"}. Correct answer: {item.answer}.</p>
              <p>{item.explanation} <q>{item.evidence}</q></p>
            </li>;
          })}</ol>
        </details>;
      })}
      <Button type="button" variant="outline" onClick={reset}>Start another attempt</Button>
    </section>}
  </section>;
}
