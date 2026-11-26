import type { Scholarship } from "./scholarship-schema.ts";

const regions: Record<string, string> = {
  EU: "Europe", HU: "Europe", FR: "Europe", CH: "Europe",
  TR: "Europe and Asia", AE: "Asia", SA: "Asia",
};

export function scholarshipRegion(code: string, countries: { code: string; region: string }[]) {
  return countries.find((country) => country.code === code)?.region ?? regions[code];
}

export function searchWords(value: string) {
  return value.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
}

export function scholarshipSearchText(item: Scholarship, countries: { code: string; name: string; region: string }[]) {
  const country = countries.find(({ code }) => code === item.countryCode);
  const destination = country?.name ?? new Intl.DisplayNames(["en"], { type: "region" }).of(item.countryCode) ?? item.countryCode;
  return searchWords([
    item.name, item.provider, item.summary, item.countryCode, destination, scholarshipRegion(item.countryCode, countries),
    ...item.fields, ...item.degreeLevels, ...item.benefits.flatMap(({ label, detail }) => [label, detail]),
    ...item.eligibility.flatMap(({ label, detail }) => [label, detail]), item.english, ...item.documents,
  ].join(" "));
}

const labels: Record<string, string> = {
  not_eligible_on_bangladeshi_citizenship_alone: "Not eligible on Bangladeshi citizenship alone",
  masters: "Master’s",
  phd: "PhD",
};

export function eligibilityLabel(value: string) {
  return labels[value] ?? value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");
}
