import { z } from "zod";
import profiles from "../../data/seeds/leiden-ranking-profiles.json";
import type { AcademicCatalog } from "./academic-schema";
import { countryCode, date, slug, str } from "./catalog-schema";

const { items, verifiedOn } = z.object({
  verifiedOn: date,
  items: z.record(slug, z.object({
    catalogName: str,
    countryCode,
    rorId: z.string().regex(/^0[0-9a-hjkmnp-tv-z]{6}[0-9]{2}$/),
    profileId: z.number().int().positive(),
  })),
}).parse(profiles);

export function withLeidenRankingProfiles(catalogue: AcademicCatalog): AcademicCatalog {
  return {
    ...catalogue,
    universities: catalogue.universities.map((university) => {
      const profile = items[university.slug];
      if (!profile || profile.catalogName !== university.name || profile.countryCode !== university.countryCode
        || (university.rorId && university.rorId !== `https://ror.org/${profile.rorId}`)) return university;
      return {
        ...university,
        rorId: university.rorId ?? `https://ror.org/${profile.rorId}`,
        rankings: [...university.rankings, {
          provider: "CWTS Leiden Ranking",
          edition: "Open Edition",
          year: 2026,
          category: "Research indicators",
          url: `https://open.leidenranking.com/ranking/2026/university/${profile.profileId}`,
          rank: null,
          license: "link-only",
          licenseUrl: "https://zenodo.org/records/23598555",
          verifiedOn,
          basis: "Institution verified against the CC0 provider dataset. The profile covers publications, scientific impact, collaboration and open access.",
        }],
      };
    }),
  };
}
