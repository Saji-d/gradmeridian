"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { dhakaDate } from "@/lib/format-date";
import { useStudyRecord } from "./study";

const drills = {
  listening: {
    text: "The evening workshop was originally scheduled for Tuesday, but it has moved to Thursday. Meet at the east entrance at quarter past six. Bring a notebook. The organizer will provide pencils.",
    questions: [
      { prompt: "What day will the workshop take place?", options: ["Tuesday", "Thursday", "Friday"], correct: "Thursday", explanation: "Thursday is the revised date." },
      { prompt: "What should participants bring?", options: ["A pencil", "A notebook", "An entrance pass"], correct: "A notebook", explanation: "The organizer supplies the pencils." },
    ],
  },
  reading: {
    text: "A neighbourhood library began lending hand tools on Saturdays. A survey of borrowers found that some had used the tools to repair furniture, while others had tried a project for the first time. The library plans to extend the service to Wednesday evenings if enough volunteers offer to help.",
    questions: [
      { prompt: "Which description best captures the passage?", options: ["A trial lending service and its possible expansion", "The financial costs of furniture repair", "The training required for library staff"], correct: "A trial lending service and its possible expansion", explanation: "The passage describes how the service is used and what could happen next." },
      { prompt: "The library has decided to open the service on Wednesday evenings.", options: ["True", "False", "Not given"], correct: "False", explanation: "The plan is conditional on finding volunteers." },
    ],
  },
};

export function ObjectivePractice({ skill }: { skill: keyof typeof drills }) {
  const drill = drills[skill];
  const [answers, setAnswers] = useState<string[]>();
  const [audioError, setAudioError] = useState("");
  const [saved, setSaved] = useState(false);
  const [start, setStart] = useState(0);
  const { save, status, record } = useStudyRecord();
  const correct = answers?.filter((answer, index) => answer === drill.questions[index].correct).length ?? 0;

  function play() {
    const synth = window.speechSynthesis;
    const voice = synth?.getVoices().find((item) => item.localService && item.lang.startsWith("en"));
    if (!voice) {
      setAudioError("A local English voice is unavailable. Use the transcript or an authorized practice recording below.");
      return;
    }
    setAudioError("");
    const utterance = new SpeechSynthesisUtterance(drill.text);
    utterance.voice = voice;
    synth.cancel();
    synth.speak(utterance);
  }

  return <section className="detail-section workspace-narrow">
    <h2>Short practice exercise</h2>
    <form className="workspace-panel workspace-form" onFocus={() => { if (!start) setStart(Date.now()); }} onSubmit={(event) => {
      event.preventDefault();
      const fields = new FormData(event.currentTarget);
      setAnswers(drill.questions.map((_, index) => String(fields.get(`answer-${index}`))));
      setSaved(false);
    }}>
      {skill === "listening" ? <>
        <Button type="button" variant="outline" onClick={play}>Play practice script</Button>
        {audioError && <p role="status">{audioError}</p>}
        <details className="speaking-prompt"><summary>Transcript</summary><p>{drill.text}</p></details>
      </> : <div className="speaking-prompt"><h3>Reading passage</h3><p>{drill.text}</p></div>}
      {drill.questions.map(({ prompt, options }, index) => <label key={prompt}>
        {prompt}<select name={`answer-${index}`} defaultValue="" required>
          <option value="" disabled>Choose an answer</option>
          {options.map((answer) => <option key={answer}>{answer}</option>)}
        </select>
      </label>)}
      <Button>Check answers</Button>
      {answers && <>
        <div className="exercise-feedback">
          <p role="status">{correct} out of {drill.questions.length} correct</p>
          <progress aria-label="Correct answers" value={correct} max={drill.questions.length} />
          <ol>{drill.questions.map((question) => <li key={question.prompt}>{question.correct}. {question.explanation}</li>)}</ol>
        </div>
        <Button type="button" variant="outline" disabled={!record || saved} onClick={() => {
          const minutes = Math.max(1, Math.min(600, Math.ceil((Date.now() - (start || Date.now())) / 60_000)));
          // Fixed before saving, so a replay after a conflict adds the same session.
          const id = crypto.randomUUID();
          const date = dhakaDate();
          setSaved(save((previous) => ({ ...previous, sessions: [...previous.sessions, {
            id, date, skill, kind: "practice",
            minutes, correct, total: drill.questions.length, notes: "Short practice exercise",
          }] })));
        }}>Save result to progress</Button>
        <p role="status">{status}</p>
      </>}
    </form>
  </section>;
}
