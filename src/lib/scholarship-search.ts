import { countries, destination, humanize } from "./catalog";
import type { Scholarship } from "./scholarship-schema";

import { scholarshipRegion, scholarshipSearchText, searchWords } from "./scholarship-text";

export function applicationWindow(item: Scholarship, today: string) {
  const { opens, closes } = item.cycle ?? {};
  if (item.cycle?.confirmedClosed || (closes && closes < today)) return "Recorded cycle closed";
  if (opens && opens > today) return "Scheduled";
  if (opens && closes) return "Within recorded dates";
  return "Window unconfirmed";
}

type Filter = { name: string; label: string; values: (item: Scholarship, today: string) => (string | null | undefined)[]; display?: (value: string) => string };
export const filters: Filter[] = [
  { name: "country", label: "Destination", values: (item) => [item.countryCode], display: destination },
  { name: "region", label: "Region", values: (item) => [scholarshipRegion(item.countryCode, countries.items)] },
  { name: "provider", label: "Provider", values: (item) => [item.provider] },
  { name: "type", label: "Provider type", values: (item) => [item.providerType], display: humanize },
  { name: "funding", label: "Funding", values: (item) => [item.fundingType], display: humanize },
  { name: "tuition", label: "Tuition covered", values: (item) => [item.tuitionCoveragePct?.toString()], display: (value) => `${value}%` },
  { name: "degree", label: "Degree level", values: (item) => item.degreeLevels, display: humanize },
  { name: "field", label: "Discipline", values: (item) => item.fields },
  { name: "window", label: "Recorded application dates", values: applicationOptions },
  { name: "year", label: "Academic year", values: (item) => [item.cycle?.academicYear] },
  { name: "intake", label: "Intake", values: (item) => [item.cycle?.intake] },
  { name: "work", label: "Work experience", values: (item) => item.eligibility
    .filter(({ label, mandatory }) => label === "Work experience" && mandatory === true).map(() => "Required") },
  { name: "fee", label: "Application fee", values: (item) => [item.applicationFee ? "Fee documented" : null] },
  { name: "bangladesh", label: "Bangladesh eligibility", values: (item) => [item.bangladeshEligibility], display: humanize },
  { name: "status", label: "Verification status", values: (item) => [item.status], display: humanize },
  { name: "verified", label: "Last reviewed (UTC)", values: (item) => [item.verifiedOn] },
];

function applicationOptions(item: Scholarship, today: string) {
  const values = [applicationWindow(item, today)];
  if (item.cycle?.closes && !item.cycle.confirmedClosed && item.cycle.closes >= today) values.push("Upcoming deadline");
  return values;
}

export const sorts = { name: "Scholarship name", deadline: "Closest upcoming deadline", funding: "Highest tuition coverage", recent: "Most recently reviewed", country: "Destination name" };
export const pageSize = 8;

export function searchScholarships(items: Scholarship[], params: URLSearchParams, today: string, matchedSlugs?: string[]) {
  const query = searchWords((params.get("q") ?? "").slice(0, 120));
  function upcoming(item: Scholarship) {
    const close = item.cycle?.closes;
    return close && !item.cycle?.confirmedClosed && close >= today ? close : "9999-12-31";
  }
  type Compare = (a: Scholarship, b: Scholarship) => number;
  const compare: Record<keyof typeof sorts, Compare> = {
    name: (a, b) => a.name.localeCompare(b.name),
    deadline: (a, b) => upcoming(a).localeCompare(upcoming(b)),
    funding: (a, b) => (b.tuitionCoveragePct ?? -1) - (a.tuitionCoveragePct ?? -1),
    recent: (a, b) => b.verifiedOn.localeCompare(a.verifiedOn),
    country: (a, b) => destination(a.countryCode).localeCompare(destination(b.countryCode)),
  };
  const sort = params.get("sort") ?? "name";
  const order = Object.hasOwn(compare, sort) ? compare[sort as keyof typeof compare] : compare.name;
  const matches = items.filter((item) => {
    if (!filters.every(({ name, values }) => !params.get(name) || values(item, today).includes(params.get(name)))) return false;
    if (!query.length) return true;
    if (matchedSlugs) return matchedSlugs.includes(item.slug);
    const tokens = scholarshipSearchText(item, countries.items);
    return query.every((term) => tokens.some((token) => token.startsWith(term)));
  }).sort((a, b) => order(a, b) || compare.name(a, b) || a.slug.localeCompare(b.slug));
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const requested = params.get("page") ?? "";
  const page = /^\d+$/.test(requested) ? Math.max(1, Math.min(pages, Number(requested))) : 1;
  return { total: matches.length, pages, page, items: matches.slice((page - 1) * pageSize, page * pageSize) };
}
