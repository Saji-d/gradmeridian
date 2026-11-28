import catalogue from "../../../data/seeds/countries.json";

const europeanCountries = new Set([
  ...catalogue.items.filter(({ region }) => region === "Europe").map(({ code }) => code),
  // European award destinations without a standalone destination profile.
  "CZ", "DK", "EE", "ES", "GR", "HU", "IE", "IS", "LT", "LU", "LV", "NO", "PL", "PT", "RO", "SI", "SK",
]);

export function priorityRegion(country: string) {
  if (country === "CA") return "Canada";
  if (europeanCountries.has(country)) return "Europe";
  return null;
}

export function interleavePriorityDestinations<T>(
  items: T[],
  countryOf: (item: T) => string,
  groupOf: (item: T) => string,
  compare: (a: T, b: T) => number,
) {
  const seen = new Map<string, number>();
  const positions = new Map<T, number>();
  // Alternate equally ranked Canadian and European opportunities before destinations outside the priority group.
  for (const item of items) {
    const region = priorityRegion(countryOf(item));
    if (!region) continue;
    const group = `${groupOf(item)}:${region}`;
    const position = seen.get(group) ?? 0;
    positions.set(item, position * 2 + (region === "Canada" ? 0 : 1));
    seen.set(group, position + 1);
  }
  const position = (item: T) => positions.get(item) ?? Number.MAX_SAFE_INTEGER;
  return items.sort((a, b) => compare(a, b) || position(a) - position(b));
}
