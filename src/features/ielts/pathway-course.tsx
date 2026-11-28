"use client";

import Link from "next/link";
import { useStudyRecord } from "./study";
import { skillStages, studyLevels } from "./study-levels";
import { pathwaySteps } from "./pathway";

export function PathwayCourse() {
  const { record, save, status } = useStudyRecord();
  const count = pathwaySteps.filter(({ id }) => record?.pathway?.[id]).length;
  return <>
    <p className="notice" role="status">{record ? `${count} of ${pathwaySteps.length} steps complete` : "Loading course progress…"}</p>
    {status && <p role="status">{status}</p>}
    <div className="listing">
      {pathwaySteps.map(({ id, title, href, action, lessons }) => <article key={id} className="row">
        <h2 className="row-title">{title}</h2>
        <ol className="learning-steps">{lessons.map((lesson) => <li key={lesson}>{lesson}</li>)}</ol>
        {id !== "baseline" && id !== "rehearsal" && <details>
          <summary>Beginner to advanced<span className="sr-only"> for {title}</span></summary>
          <ol className="learning-steps">{studyLevels.map((level, index) =>
            <li key={level}><strong>{level}</strong><p>{skillStages[id][index]}</p></li>
          )}</ol>
        </details>}
        <p><Link className="standalone" href={href}>{action}</Link></p>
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
