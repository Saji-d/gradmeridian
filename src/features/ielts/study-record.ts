import { z } from "zod";
import { pathwayIds } from "./pathway";

export const skills = ["listening", "reading", "writing", "speaking"] as const;
export const skillSchema = z.enum(skills);
const band = z.number().min(0).max(9).multipleOf(0.5);
const session = z.object({
  id: z.uuid(),
  date: z.iso.date(),
  skill: skillSchema,
  minutes: z.number().int().min(1).max(600),
  kind: z.enum(["practice", "self-assessment", "external mock", "official result"]),
  band: band.optional(),
  correct: z.number().int().min(0).max(40).optional(),
  total: z.number().int().min(1).max(40).optional(),
  notes: z.string().max(2000),
}).refine(({ correct, total }) => correct === undefined ? total === undefined : total !== undefined && correct <= total);

export const planSchema = z.object({
  start: z.iso.date(),
  exam: z.union([z.iso.date(), z.literal("")]),
  weeks: z.number().int().min(1).max(24),
  minutes: z.number().int().min(5).max(240),
  days: z.number().int().min(1).max(7),
  weakest: skillSchema,
  target: band,
});
export type StudyPlan = z.infer<typeof planSchema>;

export const studySchema = z.object({
  version: z.literal(1),
  plan: planSchema.optional(),
  pathway: z.partialRecord(z.enum(pathwayIds), z.boolean()).optional(),
  completed: z.array(z.string().regex(/^\d{4}-\d\d-\d\d$/)).max(168),
  sessions: z.array(session).max(400),
  drafts: z.object({
    task1: z.string().max(16000), task2: z.string().max(16000),
    "task1-energy": z.string().max(16000).optional(),
    "task2-transport": z.string().max(16000).optional(),
    "mock-writing-report": z.string().max(16000).optional(),
    "mock-writing-essay": z.string().max(16000).optional(),
  }),
  recording: z.string().max(1_500_000).regex(/^data:audio\/(?:webm|ogg|mp4|wav|mpeg)(?:;codecs=[\w.,-]+)?;base64,[A-Za-z0-9+/]+=*$/).optional(),
});

export type StudyRecord = z.infer<typeof studySchema>;
export const emptyStudy: StudyRecord = { version: 1, completed: [], sessions: [], drafts: { task1: "", task2: "" } };

export function schedule(plan: StudyPlan, priority = plan.weakest) {
  const cycle = [priority, ...skills.filter((skill) => skill !== priority)];
  const start = Date.parse(plan.start + "T00:00:00Z");
  return Array.from({ length: plan.weeks }, (_, week) =>
    Array.from({ length: plan.days }, (_, day) => {
      const date = new Date(start + (week * 7 + Math.floor(day * 7 / plan.days)) * 86_400_000).toISOString().slice(0, 10);
      const skill = cycle[(week * plan.days + day) % cycle.length];
      const task = day === plan.days - 1 ? (week % 4 === 3 ? "Timed mock" : "Revise missed questions") : "Skill practice";
      return { date, skill, task };
    }).filter(({ date }) => !plan.exam || date < plan.exam));
}
