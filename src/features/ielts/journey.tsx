"use client";

import Link from "next/link";
import { Check, Flame } from "lucide-react";
import { dhakaDate } from "@/lib/format-date";
import { pathwaySteps } from "./pathway";
import { useStudyRecord } from "./study";

const short: Record<string, string> = { baseline: "Baseline", listening: "Listening", reading: "Reading",
  writing: "Writing", speaking: "Speaking", rehearsal: "Rehearsal" };

/** The saved pathway and today's logged minutes. */
export function AcademyJourney() {
  const { record } = useStudyRecord();
  const done = pathwaySteps.filter(({ id }) => record?.pathway?.[id]).length;
  const current = pathwaySteps.find(({ id }) => !record?.pathway?.[id])?.id;
  const today = dhakaDate();
  const minutes = record?.sessions.filter((session) => session.date === today).reduce((sum, session) => sum + session.minutes, 0) ?? 0;
  const goal = record?.plan?.minutes;
  const met = Boolean(goal && minutes >= goal);

  return <div className="academy-top">
    <section className="journey-path" aria-labelledby="journey-title" aria-busy={!record}>
      <div className="section-heading"><h2 id="journey-title">Learning journey</h2>
        <Link className="standalone" href="/ielts/pathway">{record ? `${done} of ${pathwaySteps.length} complete` : "Open"}</Link></div>
      <ol>{pathwaySteps.map(({ id }, index) => {
        const complete = Boolean(record?.pathway?.[id]);
        return <li key={id} className={complete ? "done" : record && id === current ? "current" : undefined}>
          <Link href="/ielts/pathway">
            <span className="node">{complete ? <Check size={18} aria-hidden="true" /> : index + 1}</span>
            <span>{short[id]}</span><span className="sr-only">{complete ? ", complete" : ", not complete"}</span>
          </Link>
        </li>;
      })}</ol>
    </section>
    <section className={`daily-goal${met ? " met" : ""}`} aria-labelledby="daily-goal">
      <svg className="gauge" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="15.9" />
        <circle className="gauge-value" cx="18" cy="18" r="15.9" pathLength="100"
          strokeDasharray={`${goal ? Math.min(100, Math.round(minutes / goal * 100)) : 0} 100`} />
      </svg>
      <div>
        <h2 id="daily-goal"><Flame size={16} aria-hidden="true" /> Today</h2>
        <p role="status">{!record ? "Loading saved work…" : met ? `Daily goal met · ${minutes} min` : goal ? `${minutes} of ${goal} min logged`
          : `${minutes} min logged · no daily goal set`}</p>
        <Link className="standalone" href={goal ? "/ielts/progress" : "/ielts/study-plan"}>{goal ? "Log practice" : "Set a daily goal"}</Link>
      </div>
    </section>
  </div>;
}

export function SkillProgress({ skill }: { skill: string }) {
  const { record } = useStudyRecord();
  if (!record) return null;
  const sessions = record.sessions.filter((session) => session.skill === skill);
  const minutes = sessions.reduce((sum, session) => sum + session.minutes, 0);
  return <span className="skill-progress">{sessions.length
    ? `${sessions.length} ${sessions.length === 1 ? "session" : "sessions"} · ${minutes} min` : "No practice logged"}</span>;
}
