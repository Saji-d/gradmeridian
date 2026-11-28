import { countries, destination, humanize } from "./catalog";
import { spouseCanJoin, spouseCanWork } from "./family";
import { applicationWindow, deadlineMonth, deadlineOrder, deadlinePassed, monthName, windowLabels } from "./deadline";
import { preparationBySlug } from "./intake-preparation";
import type { Scholarship } from "./scholarship-schema";

import { eligibilityLabel, scholarshipRegion, scholarshipSearchText, searchWords } from "./scholarship-text";
import { confirmedTuitionStatus, fundingFor, hasNoApplicationFee } from "./scholarship-funding";

type Filter = { name: string; label: string; values: (item: Scholarship, now: Date) => (string | null | undefined)[]; display?: (value: string) => string };
export const fundingCategory = (item: Scholarship) => item.fundingType ?? "unknown";
export const fundingLabel = (value: string) => value === "unknown" ? "Funding not recorded" : humanize(value);

export const filters: Filter[] = [
  { name: "prepare", label: "Preparation", values: (item) => [preparationBySlug.has(item.slug) ? "2028" : null], display: () => "2028 intake" },
  { name: "country", label: "Destination", values: (item) => [item.countryCode], display: destination },
  { name: "region", label: "Region", values: (item) => [scholarshipRegion(item.countryCode, countries.items)] },
  { name: "provider", label: "Provider", values: (item) => [item.provider] },
  { name: "type", label: "Provider type", values: (item) => [item.providerType], display: humanize },
  { name: "funding", label: "Funding", values: (item) => [fundingCategory(item)], display: fundingLabel },
  { name: "coverage", label: "Verified tuition coverage", values: (item) =>
    [confirmedTuitionStatus(fundingFor(item.slug, item.officialUrl))],
  display: (value) => ({ full: "Full tuition", partial: "Partial tuition", variable: "Varies by award", none: "No tuition coverage" })[value] ?? value },
  { name: "tuition", label: "Tuition covered", values: (item) => [item.tuitionCoveragePct?.toString()], display: (value) => `${value}%` },
  { name: "degree", label: "Degree level", values: (item) => item.degreeLevels, display: humanize },
  { name: "field", label: "Discipline", values: (item) => item.fields },
  { name: "window", label: "Application dates", values: applicationOptions, display: (value) => windowLabels[value] ?? value },
  { name: "month", label: "Deadline month", values: (item, now) => [deadlineMonth(item.cycle, now)], display: (value) => monthName(value) },
  { name: "year", label: "Academic year", values: (item) => [item.cycle?.academicYear] },
  { name: "intake", label: "Intake", values: (item) => [item.cycle?.intake] },
  { name: "work", label: "Work experience", values: (item) => item.eligibility
    .filter(({ label, mandatory }) => label === "Work experience" && mandatory === true).map(() => "Required") },
  { name: "noappfee", label: "Application fee", values: (item) =>
    [hasNoApplicationFee(fundingFor(item.slug, item.officialUrl)) ? "none" : null],
  display: () => "No application fee (confirmed)" },
  { name: "bangladesh", label: "Bangladesh eligibility", values: (item) => [item.bangladeshEligibility], display: eligibilityLabel },
  { name: "spouse", label: "Spouse visa", values: (item) => [spouseCanJoin(item.countryCode) ? "join" : null], display: () => "Spouse can come" },
  { name: "spousework", label: "Spouse work", values: (item) => [spouseCanWork(item.countryCode) ? "work" : null], display: () => "Spouse can work" },
  { name: "status", label: "Verification status", values: (item) => [item.status], display: humanize },
  { name: "verified", label: "Last reviewed", values: (item) => [item.verifiedOn] },
];

function applicationOptions(item: Scholarship, now: Date) {
  const values = [applicationWindow(item, now)];
  if (item.cycle?.closes && !deadlinePassed(item.cycle, now)) values.push("Upcoming deadline");
  return values;
}

export const sorts = { name: "Scholarship name", deadline: "Closest upcoming deadline", funding: "Highest tuition coverage", recent: "Most recently reviewed", country: "Destination name" };
export const pageSize = 8;

export function searchScholarships(items: Scholarship[], params: URLSearchParams, now: Date) {
  const query = searchWords((params.get("q") ?? "").slice(0, 120));
  type Compare = (a: Scholarship, b: Scholarship) => number;
  const compare: Record<keyof typeof sorts, Compare> = {
    name: (a, b) => a.name.localeCompare(b.name),
    deadline: () => 0,
    funding: (a, b) => (b.tuitionCoveragePct ?? -1) - (a.tuitionCoveragePct ?? -1),
    recent: (a, b) => b.verifiedOn.localeCompare(a.verifiedOn),
    country: (a, b) => destination(a.countryCode).localeCompare(destination(b.countryCode)),
  };
  const sort = params.get("sort") ?? "name";
  const order = Object.hasOwn(compare, sort) ? compare[sort as keyof typeof compare] : compare.name;
  const matches = items.filter((item) => {
    if (!filters.every(({ name, values }) => !params.get(name) || values(item, now).includes(params.get(name)))) return false;
    if (!query.length) return true;
    const tokens = scholarshipSearchText(item, countries.items);
    return query.every((term) => tokens.some((token) => token.startsWith(term)));
  }).map((item) => ({
    item,
    closed: Number(deadlinePassed(item.cycle, now)),
    deadline: sort === "deadline" ? deadlineOrder(item.cycle, now) : 0,
  })).sort((a, b) => a.closed - b.closed
    || a.deadline - b.deadline || order(a.item, b.item)
    || compare.name(a.item, b.item) || a.item.slug.localeCompare(b.item.slug));
  const pages = Math.max(1, Math.ceil(matches.length / pageSize));
  const requested = params.get("page") ?? "";
  const page = /^\d+$/.test(requested) ? Math.max(1, Math.min(pages, Number(requested))) : 1;
  return { total: matches.length, pages, page, items: matches.slice((page - 1) * pageSize, page * pageSize).map(({ item }) => item) };
}
