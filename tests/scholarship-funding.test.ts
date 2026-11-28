import { describe, expect, it } from "vitest";
import { scholarships, universities } from "../src/lib/catalog";
import {
  confirmedTuitionStatus, feeText, fundingFor, fundingForDisplay, hasNoApplicationFee, stipendText, tuitionText,
} from "../src/lib/scholarship-funding";
import { searchScholarships } from "../src/lib/scholarship-search";
import { scholarshipFundingCatalog, scholarshipFundingRecord } from "../src/lib/scholarship-funding-schema";
import fundingData from "../data/seeds/scholarship-funding.json";

const funding = scholarshipFundingCatalog.parse(fundingData);

describe("scholarship funding evidence", () => {
  it("validates a separate record for every bundled scholarship and linked university", () => {
    expect(Object.keys(funding.items).toSorted()).toEqual(scholarships.items.map(({ slug }) => slug).toSorted());
    for (const award of scholarships.items) {
      const linked = universities.items.filter(({ scholarshipSlugs }) => scholarshipSlugs.includes(award.slug));
      for (const university of linked) {
        expect(funding.items[award.slug].linkedUniversities, `${award.slug} → ${university.slug}`)
          .toHaveProperty(university.slug);
      }
    }
  });

  it("requires source, date, and currency for every confirmed nonzero fee or funding figure", () => {
    for (const [scholarshipSlug, record] of Object.entries(funding.items)) {
      const fees = [record.universityApplicationFee, record.scholarshipApplicationFee, ...Object.values(record.linkedUniversities)];
      for (const fee of fees) {
        if (fee.status === "fee") {
          expect(fee.sourceUrl, scholarshipSlug).toMatch(/^https:\/\//);
          expect(fee.verifiedOn, scholarshipSlug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
          if (fee.variants.length) {
            for (const variant of fee.variants) {
              expect(variant.amount, scholarshipSlug).toBeGreaterThan(0);
              expect(variant.currency, scholarshipSlug).toMatch(/^[A-Z]{3}$/);
              expect(variant.sourceUrl, scholarshipSlug).toMatch(/^https:\/\//);
              expect(variant.verifiedOn, scholarshipSlug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
            }
          } else {
            expect(fee.amount, scholarshipSlug).toBeGreaterThan(0);
            expect(fee.currency, scholarshipSlug).toMatch(/^[A-Z]{3}$/);
          }
        } else {
          expect(fee.amount, scholarshipSlug).toBeNull();
          expect(fee.currency, scholarshipSlug).toBeNull();
        }
      }
      if (record.stipend.amount !== null) {
        expect(record.stipend.amount, scholarshipSlug).toBeGreaterThan(0);
        expect(record.stipend.currency, scholarshipSlug).toMatch(/^[A-Z]{3}$/);
        expect(record.stipend.sourceUrl, scholarshipSlug).toMatch(/^https:\/\//);
        expect(record.stipend.verifiedOn, scholarshipSlug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      for (const variant of record.stipend.variants) {
        expect(variant.amount, scholarshipSlug).toBeGreaterThan(0);
        expect(variant.maximumAmount === null || variant.maximumAmount >= variant.amount, scholarshipSlug).toBe(true);
        expect(variant.currency, scholarshipSlug).toMatch(/^[A-Z]{3}$/);
        expect(variant.period, scholarshipSlug).not.toBe("unknown");
        expect(variant.sourceUrl, scholarshipSlug).toMatch(/^https:\/\//);
        expect(variant.verifiedOn, scholarshipSlug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      }
      for (const benefit of [record.travel, record.insurance, record.familyAllowance]) {
        if (benefit.amount !== null) {
          expect(benefit.amount, scholarshipSlug).toBeGreaterThan(0);
          expect(benefit.currency, scholarshipSlug).toMatch(/^[A-Z]{3}$/);
          expect(benefit.sourceUrl, scholarshipSlug).toMatch(/^https:\/\//);
          expect(benefit.verifiedOn, scholarshipSlug).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        }
      }
    }
    expect(scholarshipFundingRecord.safeParse({
      sourceUrl: "https://example.org",
      scholarshipApplicationFee: { status: "fee", amount: 0, currency: "EUR", sourceUrl: "https://example.org", verifiedOn: "2026-11-27" },
    }).success).toBe(false);
  });

  it("only calls an award fee-free when both application stages are confirmed", () => {
    expect(hasNoApplicationFee(fundingFor("chevening-bangladesh"))).toBe(false);
    expect(hasNoApplicationFee(fundingFor("kaust-fellowship"))).toBe(true);
    expect(confirmedTuitionStatus(fundingFor("swedish-institute-global-professionals-2027"))).toBe("full");
    const results = searchScholarships(scholarships.items, new URLSearchParams("noappfee=none"), new Date("2026-11-27"));
    expect(results.items.map(({ slug }) => slug)).toEqual([
      "cybersure-emjm-scholarship-2027",
      "deai-erasmus-mundus-scholarship-2027",
      "emai-tuition-fee-waiver-2027",
      "emildai-scholarships-and-waivers-2027",
      "kaust-fellowship",
      "turkiye-scholarships-graduate",
    ]);
  });

  it("filters only by tuition coverage explicitly recorded in the evidence file", () => {
    const results = (status: string) => {
      const search = (page: number) => searchScholarships(scholarships.items,
        new URLSearchParams({ coverage: status, page: String(page) }), new Date("2026-11-27"));
      return Array.from({ length: search(1).pages }, (_, index) => search(index + 1).items).flat();
    };
    expect(results("full").length).toBeGreaterThan(0);
    expect(results("full").every(({ slug }) => confirmedTuitionStatus(fundingFor(slug)) === "full")).toBe(true);
    expect(results("partial").map(({ slug }) => slug)).toContain("liu-international-scholarship-2027");
    expect(results("variable").map(({ slug }) => slug)).toContain("helsinki-scholarship-programme-2027");
    expect(results("unknown")).toHaveLength(0);
  });

  it("preserves previously verified catalogue tuition values without admitting them to the new evidence filter", () => {
    const catalogueValue = fundingForDisplay(
      "chevening-bangladesh",
      "https://www.chevening.org/scholarship/bangladesh/",
      100,
      "2026-11-25",
    );
    expect(tuitionText(catalogueValue)).toBe("Full tuition");
    expect(catalogueValue.tuitionCoverage.sourceUrl)
      .toBe("https://www.chevening.org/scholarship/bangladesh/");
    expect(catalogueValue.tuitionCoverage.verifiedOn).toBe("2026-11-25");
    expect(confirmedTuitionStatus(fundingFor("chevening-bangladesh"))).toBeNull();
    expect(tuitionText(fundingForDisplay(
      "helsinki-scholarship-programme-2027",
      "https://catalogue.example/helsinki",
      100,
      "2026-11-25",
    ))).toBe("Varies by award");
  });

  it("keeps unpublished fee and family support unknown instead of treating it as free or zero", () => {
    const ediss = fundingFor("ediss-erasmus-mundus-scholarship-2027");
    expect(ediss.universityApplicationFee.status).toBe("unknown");
    expect(ediss.universityApplicationFee.amount).toBeNull();
    expect(ediss.familyAllowance.status).toBe("unknown");
    expect(hasNoApplicationFee(ediss)).toBe(false);
    const emai = fundingFor("emai-tuition-fee-waiver-2027");
    expect(emai.scholarshipApplicationFee.status).toBe("no-fee");
    expect(emai.familyAllowance.status).toBe("unknown");
  });

  it("keeps verified values in their source currency and unresearched values unknown", () => {
    expect(stipendText(fundingFor("daad-epos"))).toBe("EUR 992-1,400 per month (varies by award type)");
    expect(stipendText(fundingFor("kaust-fellowship"))).toBe("USD 20,000-30,000 per year (varies by award type)");
    expect(stipendText(fundingFor("turkiye-scholarships-graduate")))
      .toBe("TRY 9,500-13,000 per month (varies by award type)");
    expect(stipendText(fundingFor("maastricht-nl-high-potential")))
      .toBe("EUR 20,150-38,750 total (varies by award type)");
    expect(stipendText(fundingFor("commonwealth-masters"))).toBe("GBP 1,712-2,000 per month (varies by award type)");
    expect(fundingFor("commonwealth-masters").familyAllowance.detail).toMatch(/GBP 622 per month.*GBP 154 per month/);
    expect(fundingFor("maastricht-nl-high-potential").insurance.amount).toBe(700);
    expect(tuitionText(fundingFor("aalto-excellence-scholarship-2027"))).toBe("Full tuition");
    for (const slug of [
      "aalto-excellence-scholarship-2027",
      "helsinki-scholarship-programme-2027",
      "kth-scholarship-2027",
      "uppsala-global-scholarship-2027",
    ]) {
      expect(stipendText(fundingFor(slug))).toBe("No living-cost stipend");
    }
    for (const slug of ["chevening-bangladesh", "gates-cambridge-international"]) {
      expect(stipendText(fundingFor(slug))).toBe("Stipend provided; amount not verified");
    }
    expect(stipendText(fundingFor("erasmus-mundus-joint-masters"))).toBe("EUR 1,400 per month");
    expect(tuitionText(fundingFor("daad-epos"))).toBe("No tuition coverage");
    expect(fundingFor("mext-research-bangladesh").familyAllowance.status).toBe("not-included");
    expect(tuitionText(fundingFor("helsinki-scholarship-programme-2027"))).toBe("Varies by award");
    expect(fundingFor("helsinki-scholarship-programme-2027").tuitionCoverage.detail).toMatch(/50% or 100%/);
    expect(fundingFor("daad-epos").scholarshipApplicationFee.verifiedOn).toBeNull();
    expect(hasNoApplicationFee(fundingFor("not-yet-published", "https://example.org/award"))).toBe(false);
    expect(fundingFor("gates-cambridge-international").linkedUniversities["university-of-cambridge"].variants
      .map(({ amount }) => amount)).toEqual([85, 20]);
    expect(feeText(fundingFor("gates-cambridge-international").linkedUniversities["university-of-cambridge"]))
      .toBe("GBP (varies by course)");
  });
});
