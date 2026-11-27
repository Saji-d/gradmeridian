"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { dhakaDate, formatDate } from "@/lib/format-date";
import { nextStudyDay } from "@/features/dashboard/summary";
import { buttonVariants } from "@/components/ui/button";
import { useStudyRecord } from "./study";
import { schedule } from "./study-record";

export function NextPractice() {
  const { record } = useStudyRecord();
  const today = dhakaDate();
  const next = record ? nextStudyDay(record, today) : null;
  const plan = record?.plan;
  const planned = plan ? schedule(plan).flat() : [];
  const complete = planned.filter(day => record?.completed.includes(day.date)).length;
  const latestBand = record?.sessions.filter(item => item.band !== undefined)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return <section className="learning-next" aria-labelledby="next-practice">
    <div>
      <h2 id="next-practice">Your next practice</h2>
      {next && next !== "finished" ? <p>{next.date === today ? "Today" : formatDate(next.date)} · {next.task} · {next.skill} · {plan?.minutes} min</p>
        : <p>{next === "finished" ? "Your saved plan has no remaining study days." : "Make a study plan to schedule your next practice."}</p>}
      {plan && <p><strong>Target band {plan.target}</strong>{latestBand && <> · Latest logged band {latestBand.band} ({latestBand.kind})</>}</p>}
      {planned.length > 0 && <label className="learning-meter">{complete} of {planned.length} planned days complete
        <progress value={complete} max={planned.length} /></label>}
    </div>
    <div className="learning-actions">
      <Link className={buttonVariants()} href={!next || next === "finished" ? "/ielts/study-plan"
        : next.task === "Timed mock" ? "/ielts/mock-tests" : `/ielts/${next.skill}`}>
        {next && next !== "finished" ? "Continue learning" : "Open study plan"} <ArrowRight size={16} aria-hidden="true" />
      </Link>
      <Link className="standalone" href="/ielts/progress">View progress</Link>
    </div>
  </section>;
}
