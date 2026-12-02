"use client";

import Link from "next/link";
import { Check } from "lucide-react";
import { useStudyRecord } from "./study";
import { skillStages, studyLevels } from "./study-levels";
import { pathwaySteps } from "./pathway";

export function PathwayCourse() {
  const { record, save, status } = useStudyRecord();
  const count = pathwaySteps.filter(({ id }) => record?.pathway?.[id]).length;
  const next = record && pathwaySteps.find(({ id }) => !record.pathway?.[id]);
  return <>
    <div className="course-progress">
      <progress value={count} max={pathwaySteps.length} aria-label="Pathway progress" />
      <p role="status">{record ? `${count} of ${pathwaySteps.length} steps complete` : "Loading course progress…"}</p>
      {next && <Link className="standalone" href={next.href}>Next: {next.title}</Link>}
      {record && !next && <Link className="standalone" href="/ielts/progress">Review practice history</Link>}
    </div>
    {status && <p role="status">{status}</p>}
    <div className="course-path">
      {pathwaySteps.map(({ id, title, href, action, lessons }, index) => <article key={id} className={`stage${record?.pathway?.[id] ? " done" : ""}`}>
        <span className="node" aria-hidden="true">{record?.pathway?.[id] ? <Check size={20} /> : index + 1}</span>
        <h2>{title}</h2>
        <Link className="standalone" href={href}>{action}</Link>
        <details>
          <summary>Lessons<span className="sr-only"> for {title}</span></summary>
          <ol className="learning-steps">{lessons.map((lesson) => <li key={lesson}>{lesson}</li>)}</ol>
        </details>
        {id !== "baseline" && id !== "rehearsal" && <details>
          <summary>Beginner to advanced<span className="sr-only"> for {title}</span></summary>
          <ol className="learning-steps">{studyLevels.map((level, position) =>
            <li key={level}><strong>{level}</strong><p>{skillStages[id][position]}</p></li>
          )}</ol>
        </details>}
        <label className="workspace-check">
          <input type="checkbox" checked={record?.pathway?.[id] ?? false} disabled={!record}
            onChange={(event) => {
              const checked = event.target.checked;
              save((previous) => ({ ...previous, pathway: { ...previous.pathway, [id]: checked } }));
            }} />
          Mark {title.toLowerCase()} complete
        </label>
      </article>)}
    </div>
  </>;
}
