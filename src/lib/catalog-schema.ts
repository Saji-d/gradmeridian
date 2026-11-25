import { z } from "zod";

export const str = z.string().min(1);
export const url = z.url({ protocol: /^https$/ }).refine((value) => {
  const parsed = new URL(value);
  return !parsed.username && !parsed.password;
});
export const date = z.iso.date();
export const sources = z.array(z.object({ url, covers: str })).min(1);
export const slug = str.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const record = { slug, name: str, sources };
export const countryCode = str.regex(/^[A-Z]{2}$/);
