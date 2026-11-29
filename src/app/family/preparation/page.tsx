import Link from "next/link";
import { Heading } from "@/components/editorial";
import { CountryArt } from "@/components/art";
import { OpenFromHash } from "@/components/open-from-hash";
import { guides, reviewedOn } from "./guides";

export const metadata = { title: "Country preparation guides" };

export default function PreparationPage() {
  return <>
    <Heading title="Country preparation guides" date={reviewedOn}
      description="Plan a 2028 computing master’s from Bangladesh with your spouse. Recheck the linked permit rules, fees and deadlines before applying. 2028 requirements remain pending where authorities have yet to publish them." />
    <OpenFromHash />
    <nav className="chips" aria-label="Preparation destinations">
      {guides.map(({ country, code }) => <a className="chip" href={`#${code}`} key={code}>{country}</a>)}
    </nav>
    <section className="workspace-panel" aria-labelledby="before-you-apply">
      <h2 id="before-you-apply">Prepare in Bangladesh</h2>
      <ol className="preparation-steps">
        <li>Check both passports against civil and academic records. Resolve inconsistent names or dates early. <a href="https://www.epassport.gov.bd/instructions/instructions">Bangladesh e-passport instructions</a></li>
        <li>Request official degree certificates, transcripts with the original grading scale and course descriptions for prerequisite checks. Prepare programme-specific English evidence, references and a research proposal where required.</li>
        <li>Set aside marriage records and confirm destination rules for translation and legalisation before paying for either. Keep a funding folder with award letters, tuition receipts and bank evidence.</li>
        <li>Use the <Link href="/documents">document checklist</Link> for preparation and the <Link href="/planner">two-person planner</Link> to compare out-of-pocket costs and proof of funds. Record household coverage only where the award terms support it.</li>
      </ol>
    </section>
    <div className="awards family-ledger">
      {guides.map(({ country, code, steps }, index) => <article className="award guide" id={code} key={code}>
        <header><CountryArt code={code} /><h2 className="award-title">{country}</h2></header>
        <details open={index === 0}>
        <summary>{steps.length} steps<span className="sr-only"> for {country}</span></summary>
        <p className="workspace-links">
          <Link href={`/programs?country=${code}`}>Programmes</Link>
          <Link href={`/family#${code}`}>Spouse evidence</Link>
        </p>
        <ol className="preparation-steps">
          {steps.map(({ title, detail, sources }) => <li key={title}>
            <h3>{title}</h3>
            <p>{detail}</p>
            <ul className="sources">{sources.map(([label, url]) => <li key={url}><a href={url}>{label}</a></li>)}</ul>
          </li>)}
        </ol>
        </details>
      </article>)}
    </div>
  </>;
}
