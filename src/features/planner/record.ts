import { z } from "zod";
import { canonical, merge3 } from "../sync/merge3";

export const plannerStorageKey = "gradmeridian.budget-planner.v1";

const draftValue = z.object({
  amount: z.string(),
  currency: z.string(),
  period: z.enum(["one-time", "monthly", "yearly", "program-total", "unknown"]),
  confirmed: z.boolean(),
  referenceUrl: z.string(),
  referenceDate: z.string(),
}).partial();
const scenario = z.object({
  awardSlug: z.string(),
  universitySlug: z.string().optional(),
  months: z.string(),
  values: z.record(z.string(), draftValue),
});

export type DraftValue = z.infer<typeof draftValue>;
export type ScenarioDraft = z.infer<typeof scenario>;
export const blankScenario = (): ScenarioDraft => ({ awardSlug: "", months: "", values: {} });
export const legacyPlannerSchema = z.tuple([scenario, scenario]);
export const plannerSchema = z.object({ first: scenario, second: scenario });
export type PlannerRecord = z.infer<typeof plannerSchema>;
export const emptyPlanner: PlannerRecord = { first: blankScenario(), second: blankScenario() };
export const plannerSlots = ["first", "second"] as const;

export function mergePlannerRecovery(base: PlannerRecord, mine: PlannerRecord, theirs: PlannerRecord) {
  const conflicts = plannerSlots.filter((slot) => {
    const before = base[slot];
    const local = mine[slot];
    const saved = theirs[slot];
    return local.awardSlug !== saved.awardSlug
      && canonical(local) !== canonical(before) && canonical(saved) !== canonical(before);
  });
  // A different scholarship changes the meaning of every input in that plan.
  const safeLocal = { ...mine };
  for (const slot of conflicts) safeLocal[slot] = theirs[slot];
  const result = merge3(base, safeLocal, theirs);
  return { value: result.value, clashes: [...result.clashes, ...conflicts] };
}
