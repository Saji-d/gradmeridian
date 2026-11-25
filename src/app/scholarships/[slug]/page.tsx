import Link from "next/link";
import { notFound } from "next/navigation";
import { Facts, Heading, Sources, TextList } from "@/components/editorial";
import { destination, formatDate, humanize, scholarships } from "@/lib/catalog";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  return { title: scholarships.items.find((item) => item.slug === slug)?.name ?? "Scholarship not found" };
}

export default async function ScholarshipDetail({ params }: Props) {
  const { slug } = await params;
  const item = scholarships.items.find((entry) => entry.slug === slug);
  if (!item) notFound();

  return <div className="detail">
    <Link className="back" href="/scholarships">← Scholarships</Link>
    <Heading title={item.name} description={item.summary} date={scholarships.verifiedOn} />
    <Facts items={[
      ["Destination", destination(item.countryCode)], ["Provider", item.provider],
      ["Provider type", humanize(item.providerType)], ["Status", humanize(item.status)],
      ["Degree levels", item.degreeLevels.map(humanize).join(", ")],
      ["Fields", item.fields.join(", ") || null],
      ["Funding", humanize(item.fundingType)],
      ["Tuition coverage", item.tuitionCoveragePct === null ? null : `${item.tuitionCoveragePct}%`],
    ]} />
    <section className="detail-section"><h2>Funding and benefits</h2>
      <TextList items={item.benefits.map(({ label, detail }) => `${label} — ${detail}`)} />
    </section>
    <section className="detail-section"><h2>Eligibility</h2>
      <Facts items={[["Bangladesh eligibility", humanize(item.bangladeshEligibility)], ["Language requirements", item.english]]} />
      <TextList items={item.eligibility.map(({ label, detail, mandatory }) => `${label}${mandatory ? " (required)" : ""} — ${detail}`)} />
    </section>
    <section className="detail-section"><h2>Application</h2>
      <Facts items={[
        ["Cycle", item.cycle?.label],
        ["Opens", item.cycle?.opens ? formatDate(item.cycle.opens) : null],
        ["Deadline", item.cycle?.closes ? formatDate(item.cycle.closes) : null],
      ]} />
      {item.cycle?.notes && <p>{item.cycle.notes}</p>}
      <p><a href={item.officialUrl}>Official award information</a></p>
      <p>{item.applicationUrl ? <a href={item.applicationUrl}>Official application page</a> : "Application link not verified."}</p>
      <h3>Required documents</h3><TextList items={item.documents} />
    </section>
    <section className="detail-section"><h2>Verification gaps</h2>
      {item.missing.length ? <TextList items={item.missing} /> : <p>The catalogue records no additional verification gaps.</p>}
    </section>
    <Sources items={item.sources} />
  </div>;
}
