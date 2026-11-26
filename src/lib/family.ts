import data from "../../data/seeds/family.json";
import { familyCatalog, type FamilyRecord } from "./family-schema";

export const family = familyCatalog.parse(data);
const byCode = new Map(family.items.map((item) => [item.code, item]));

export const familyFor = (code: string): FamilyRecord | undefined => byCode.get(code);

export const spouseLabels: Record<FamilyRecord["spouseVisa"]["status"], string> = {
  yes: "Spouse can apply", conditional: "Spouse allowed with conditions",
  exception: "Not for most master’s students", no: "No spouse visa for master’s students", unknown: "Spouse visa not confirmed",
};
export const togetherLabels: Record<FamilyRecord["together"]["status"], string> = {
  yes: "Can apply and travel together", conditional: "Together only in some cases",
  no: "Cannot apply together as a dependant", unknown: "Timing not confirmed",
};
export const workLabels: Record<FamilyRecord["workRights"]["status"], string> = {
  full: "Spouse can work", limited: "Spouse work is limited", "permit-required": "Spouse needs a work permit",
  none: "Spouse cannot work", unknown: "Spouse work not confirmed",
};

/** Colour carries the same meaning everywhere: green is open, amber has conditions, grey is shut or unknown. */
export const tone = (status: string) =>
  status === "yes" || status === "full" ? " pill-open"
    : status === "exception" ? " pill-soon"
    : status === "conditional" || status === "limited" || status === "permit-required" ? " pill-soon" : "";

/** The countries the owner asked to see first, in order. Others follow alphabetically. */
const priority = ["SE", "FI", "DE", "IT", "NL", "FR", "CH", "HU", "IE", "CA", "AU", "JP", "KR", "GB", "US"];
export const rank = (code: string) => {
  const index = priority.indexOf(code);
  return index < 0 ? priority.length : index;
};

export function money(amount: number, currency: string) {
  return `${currency} ${new Intl.NumberFormat("en").format(amount)}`;
}

/** Whether a destination passes the spouse filters. Unknown never counts as yes. */
export const spouseCanJoin = (code: string) => ["yes", "conditional"].includes(familyFor(code)?.spouseVisa.status ?? "unknown");
export const spouseCanWork = (code: string) => ["full", "limited"].includes(familyFor(code)?.workRights.status ?? "unknown");
