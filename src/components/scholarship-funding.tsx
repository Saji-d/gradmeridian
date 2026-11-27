import { formatDate } from "@/lib/format-date";
import { feeText, stipendText, tuitionText } from "@/lib/scholarship-funding";
import { universityApplicationFee } from "@/lib/scholarship-funding";
import type { FeeEvidence, FundingBenefit, FundingRecord } from "@/lib/scholarship-funding-schema";

export function FundingEvidence({ sourceUrl, verifiedOn }: { sourceUrl: string | null; verifiedOn: string | null }) {
  return <span className="funding-evidence">
    {sourceUrl
      ? <a href={sourceUrl}>Official source<span className="sr-only"> for this funding detail</span></a>
      : "Source not available"}
    {" · "}{verifiedOn ? `Checked ${formatDate(verifiedOn)}` : "Not verified"}
  </span>;
}

function Fact({ label, value, sourceUrl, verifiedOn }: {
  label: string;
  value: string;
  sourceUrl: string | null;
  verifiedOn: string | null;
}) {
  return <div>
    <dt>{label}</dt>
    <dd className={value === "Not verified" ? "unknown" : undefined}><span>{value}</span>
      <FundingEvidence sourceUrl={sourceUrl} verifiedOn={verifiedOn} />
    </dd>
  </div>;
}

function feeDetails(fee: FeeEvidence) {
  const refundability = {
    refundable: "Refundable",
    "non-refundable": "Non-refundable",
    conditional: "Refundability depends on the stated conditions",
    unknown: "Refundability not verified",
  }[fee.refundability];
  const waiver = {
    available: fee.waiverDetails ?? "A fee waiver is available; eligibility details need checking.",
    "not-available": "The source says no fee waiver is available.",
    "not-applicable": "A waiver is not applicable.",
    unknown: "Fee-waiver availability not verified",
  }[fee.waiver];
  return [refundability, waiver, fee.detail].filter(Boolean).join(". ");
}

function feeLabel(fee: FeeEvidence) {
  if (fee.status === "fee" && fee.variants.length) return feeText(fee);
  if (fee.status === "fee" && fee.amount !== null && fee.currency) {
    const refundability = fee.refundability === "unknown"
      ? "Refundability not verified"
      : fee.refundability === "conditional" ? "Refundability conditional"
        : fee.refundability === "non-refundable" ? "Non-refundable" : "Refundable";
    return `${feeText(fee)} · ${refundability}`;
  }
  return feeText(fee);
}

function SectionFact({ label, value, detail, sourceUrl, verifiedOn }: {
  label: string;
  value: string;
  detail: string | null;
  sourceUrl: string | null;
  verifiedOn: string | null;
}) {
  return <div>
    <dt>{label}</dt>
    <dd className={value === "Not verified" ? "unknown" : undefined}><span>{value}</span>
      {detail && <p>{detail}</p>}
      <FundingEvidence sourceUrl={sourceUrl} verifiedOn={verifiedOn} />
    </dd>
  </div>;
}

function periodText(period: FundingRecord["stipend"]["period"]) {
  return {
    month: "per month",
    year: "per year",
    semester: "per semester",
    "one-time": "one time",
    "program-total": "total",
    unknown: "period not stated",
  }[period];
}

function benefitText(benefit: FundingBenefit) {
  const status = benefit.status === "unknown" ? "Not verified"
    : benefit.status === "provided" ? "Provided"
      : benefit.status === "conditional" ? "Conditional" : "Not included";
  if (benefit.amount === null || benefit.currency === null) return status;
  return `${status} · ${benefit.currency} ${new Intl.NumberFormat("en").format(benefit.amount)} ${periodText(benefit.period)}`;
}

function FeeFact({ label, fee }: { label: string; fee: FeeEvidence }) {
  const details = feeDetails(fee);
  return <div>
    <dt>{label}</dt>
    <dd className={fee.status === "unknown" ? "unknown" : undefined}><span>{feeLabel(fee)}</span>
      {details && <p>{details}</p>}
      {fee.variants.length > 0 && <ul className="funding-fee-variants">
        {fee.variants.map((variant) => <li key={`${variant.scope}-${variant.amount}`}>
          <strong>{variant.scope}:</strong> {variant.currency} {new Intl.NumberFormat("en").format(variant.amount)}.
          {" "}{variant.refundability === "unknown" ? "Refundability not verified" : `${variant.refundability} refundability`}.
          {" "}{variant.waiverDetails ?? "Fee-waiver availability not verified"}
          <FundingEvidence sourceUrl={variant.sourceUrl} verifiedOn={variant.verifiedOn} />
        </li>)}
      </ul>}
      <FundingEvidence sourceUrl={fee.sourceUrl} verifiedOn={fee.verifiedOn} />
      {fee.waiverSourceUrl && <p>Waiver eligibility
        <FundingEvidence sourceUrl={fee.waiverSourceUrl} verifiedOn={fee.waiverVerifiedOn} />
      </p>}
    </dd>
  </div>;
}

function feesMatch(left: FeeEvidence, right: FeeEvidence) {
  return left.status === right.status
    && left.amount === right.amount
    && left.currency === right.currency
    && left.refundability === right.refundability
    && left.waiver === right.waiver
    && left.sourceUrl === right.sourceUrl
    && JSON.stringify(left.variants) === JSON.stringify(right.variants);
}

function StipendFact({ record }: { record: FundingRecord }) {
  const stipend = record.stipend;
  return <div>
    <dt>Stipend or living support</dt>
    <dd className={stipendText(record) === "Not verified" ? "unknown" : undefined}><span>{stipendText(record)}</span>
      {stipend.detail && <p>{stipend.detail}</p>}
      {stipend.variants.length > 0 && <ul className="funding-money-variants">
        {stipend.variants.map((variant) => {
          const amount = variant.maximumAmount === null
            ? new Intl.NumberFormat("en").format(variant.amount)
            : `${new Intl.NumberFormat("en").format(variant.amount)}-${new Intl.NumberFormat("en").format(variant.maximumAmount)}`;
          return <li key={`${variant.scope}-${variant.amount}`}>
            <strong>{variant.scope}:</strong> {variant.currency} {amount} {periodText(variant.period)}
            {variant.duration ? ` (${variant.duration})` : ""}
            <FundingEvidence sourceUrl={variant.sourceUrl} verifiedOn={variant.verifiedOn} />
          </li>;
        })}
      </ul>}
      <FundingEvidence sourceUrl={stipend.sourceUrl} verifiedOn={stipend.verifiedOn} />
    </dd>
  </div>;
}

export function ScholarshipFundingSummary({ record }: { record: FundingRecord }) {
  const universityFee = universityApplicationFee(record);
  return <dl className="key-facts funding-summary">
    <Fact label="Tuition covered" value={tuitionText(record)} sourceUrl={record.tuitionCoverage.sourceUrl}
      verifiedOn={record.tuitionCoverage.verifiedOn} />
    <Fact label="Stipend" value={stipendText(record)} sourceUrl={record.stipend.sourceUrl}
      verifiedOn={record.stipend.verifiedOn} />
    <Fact label="University application fee" value={feeLabel(universityFee)} sourceUrl={universityFee.sourceUrl}
      verifiedOn={universityFee.verifiedOn} />
    <Fact label="Scholarship application fee" value={feeLabel(record.scholarshipApplicationFee)}
      sourceUrl={record.scholarshipApplicationFee.sourceUrl} verifiedOn={record.scholarshipApplicationFee.verifiedOn} />
  </dl>;
}

export function ScholarshipFundingDetails({ record, universityNames = {} }: {
  record: FundingRecord;
  universityNames?: Record<string, string>;
}) {
  const universityFee = universityApplicationFee(record);
  const linkedFees = Object.entries(record.linkedUniversities);
  const showGeneralUniversityFee = linkedFees.length !== 1 || !feesMatch(universityFee, linkedFees[0][1]);
  return <div className="funding-details">
    <h4>Application fees</h4>
    <dl>
      {showGeneralUniversityFee && <FeeFact label="University or programme application" fee={universityFee} />}
      <FeeFact label="Separate scholarship application" fee={record.scholarshipApplicationFee} />
      {linkedFees.map(([slug, fee]) => <FeeFact
        key={slug}
        label={`${universityNames[slug] ?? slug} application`}
        fee={fee}
      />)}
    </dl>
    <h4>Tuition and funding</h4>
    <dl>
      <SectionFact label="Tuition coverage" value={tuitionText(record)} detail={record.tuitionCoverage.detail}
        sourceUrl={record.tuitionCoverage.sourceUrl} verifiedOn={record.tuitionCoverage.verifiedOn} />
      <StipendFact record={record} />
      <SectionFact label="Travel" value={benefitText(record.travel)}
      detail={record.travel.detail} sourceUrl={record.travel.sourceUrl} verifiedOn={record.travel.verifiedOn} />
      <SectionFact label="Insurance" value={benefitText(record.insurance)}
      detail={record.insurance.detail} sourceUrl={record.insurance.sourceUrl} verifiedOn={record.insurance.verifiedOn} />
      <SectionFact label="Family or spouse allowance" value={benefitText(record.familyAllowance)}
      detail={record.familyAllowance.detail} sourceUrl={record.familyAllowance.sourceUrl}
      verifiedOn={record.familyAllowance.verifiedOn} />
    </dl>
  </div>;
}
