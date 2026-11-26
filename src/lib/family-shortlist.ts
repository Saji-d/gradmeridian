import { scholarships, universities } from "./catalog";
import { familyFor, rank } from "./family";
import { livingCategories, livingCost } from "./living-costs";
import { fundingFor } from "./scholarship-funding";

const categories = Object.entries(livingCategories) as [keyof typeof livingCategories, string][];

export function familyShortlist() {
  return scholarships.items.flatMap((award) => {
    if (!award.degreeLevels.includes("masters") || award.fundingType !== "full") return [];
    const family = familyFor(award.countryCode);
    if (!family || !["yes", "conditional"].includes(family.spouseVisa.status) || !family.spouseVisa.sourceUrl) return [];
    const funding = fundingFor(award.slug);
    if (funding.tuitionCoverage.status !== "full" || funding.stipend.status !== "provided") return [];
    const linked = universities.items.filter((university) =>
      university.countryCode === award.countryCode && university.scholarshipSlugs.includes(award.slug));
    const university = linked.length === 1 ? linked[0] : undefined;
    const benchmarks = categories.map(([id, label]) => ({
      label,
      cost: livingCost(award.countryCode, university?.slug ?? "", id),
    }));
    if (!benchmarks.some(({ cost }) => cost !== null)) return [];
    return [{ award, family, funding, university, benchmarks }];
  }).sort((left, right) => rank(left.award.countryCode) - rank(right.award.countryCode)
    || left.award.name.localeCompare(right.award.name, "en"));
}
