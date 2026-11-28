const release = "https://www.timeshighereducation.com/sites/default/files/europe_-_wur27_pr_v3.pdf";
const globalRelease = "https://www.timeshighereducation.com/press-releases/asia-overtakes-continental-europe-world-university-rankings-2027";

export const the2027 = {
  provider: "Times Higher Education",
  credit: "Times Higher Education World University Rankings 2027",
  fullList: "https://www.timeshighereducation.com/world-university-rankings/latest/world-ranking",
  verifiedOn: "2026-11-28",
};

// Positions transcribed from the 2027 column of the authorized press tables.
const positions = new Map([
  ["university-of-oxford", "1"],
  ["university-of-cambridge", "5"],
  ["eth-zurich", "12"],
  ["university-of-toronto", "22"],
  ["university-of-edinburgh", "=29"],
  ["university-of-melbourne", "=34"],
  ["epfl", "36"],
  ["mcgill-university", "43"],
  ["university-of-british-columbia", "44"],
  ["ku-leuven", "=45"],
  ["delft-university-of-technology", "50"],
  ["monash-university", "61"],
  ["university-of-amsterdam", "=62"],
  ["kaist", "64"],
  ["university-of-queensland", "=73"],
  ["unsw-sydney", "=75"],
  ["australian-national-university", "77"],
  ["universite-paris-saclay", "78"],
  ["university-of-groningen", "87"],
  ["university-of-bonn", "89"],
  ["rwth-aachen-university", "90"],
  ["university-of-bologna", "=111"],
]);

export function theWorldRanking(slug: string) {
  const rank = positions.get(slug);
  if (!rank) return;
  return {
    position: rank.startsWith("=") ? `Joint #${rank.slice(1)}` : `#${rank}`,
    source: slug === "university-of-bologna" ? globalRelease : release,
  };
}
