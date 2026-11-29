import { z } from "zod";

export const statuses = [
  "Discovered", "Interested", "Shortlisted", "Eligibility under review", "Preparing documents",
  "Application in progress", "Submitted", "Interview scheduled", "Decision pending",
  "Accepted", "Rejected", "Withdrawn",
] as const;

export const documentTypes = [
  "Passport", "Bachelor's degree certificate", "Academic transcripts", "School or college certificates",
  "English proficiency certificate", "Recommendation letters", "Statement of purpose", "Motivation letter",
  "Curriculum vitae", "Research proposal", "Employment certificates", "Professional portfolio",
  "Programme-specific documents", "Grading scale and course descriptions",
  "Admission letter and tuition evidence", "Bank statements and funding letters",
  "Marriage certificate and spouse passport", "Translations and legalisation", "Health insurance evidence",
] as const;

const title = z.string().trim().min(1).max(180);
const status = z.enum(statuses);
const date = z.union([z.iso.date(), z.literal("")]);
const documentType = z.enum(documentTypes);
const unique = <T extends { id: string }>(rows: T[]) => new Set(rows.map(({ id }) => id)).size === rows.length;

export const applicationFields = z.object({
  name: title,
  organization: z.string().trim().max(180),
  status,
  deadline: date,
  interview: date,
  notes: z.string().max(4000),
  interviewNotes: z.string().max(4000),
});

export const applicationSchema = applicationFields.extend({
  id: z.uuid(),
  tasks: z.array(z.object({
    id: z.uuid(), title, due: date, done: z.boolean(),
  })).max(50).refine(unique),
  required: z.array(documentType).max(documentTypes.length),
  history: z.array(z.object({ at: z.iso.datetime(), status })).min(1).max(100),
});

export const outreachStatuses = ["To contact", "Contacted", "Replied", "Closed"] as const;
export const outreachFields = z.object({
  name: title,
  institution: title,
  status: z.enum(outreachStatuses),
  followUp: date,
  notes: z.string().max(1000),
});
const outreachContact = outreachFields.extend({ id: z.uuid() });
export type OutreachContact = z.infer<typeof outreachContact>;

export const applicationsSchema = z.object({
  version: z.literal(1),
  applications: z.array(applicationSchema).max(150).refine(unique),
  documents: z.array(documentType).max(documentTypes.length),
  reminderDays: z.number().int().min(0).max(90),
  outreach: z.array(outreachContact).max(50).refine(unique).optional(),
});
export const browserApplicationsSchema = applicationsSchema.extend({ outreach: z.never().optional() });
export type ApplicationsRecord = z.infer<typeof applicationsSchema>;
export type Application = z.infer<typeof applicationSchema>;
export const emptyApplications: ApplicationsRecord = { version: 1, applications: [], documents: [], reminderDays: 7 };

export function applicationEvents(applications: Application[]) {
  return applications.flatMap((application) => [
    ...(application.deadline ? [{ key: `${application.id}-deadline`, id: application.id,
      name: `Application deadline: ${application.name}`, date: application.deadline }] : []),
    ...(application.interview ? [{ key: `${application.id}-interview`, id: application.id,
      name: `Interview: ${application.name}`, date: application.interview }] : []),
    ...application.tasks.filter(({ due, done }) => due && !done).map((task) => ({
      key: task.id, id: application.id, name: `${task.title} (${application.name})`, date: task.due,
    })),
  ]).sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

/** Upcoming events in the window, plus unfinished past deadlines and tasks. */
export function dueReminders(applications: Application[], today: string, through: string) {
  const byId = new Map(applications.map((application) => [application.id, application]));
  return applicationEvents(applications).filter(({ key, id, date }) => {
    const status = byId.get(id)!.status;
    if (["Accepted", "Rejected", "Withdrawn"].includes(status) || date > through) return false;
    if (date >= today) return true;
    if (key.endsWith("-interview")) return false;
    return !(key.endsWith("-deadline") && ["Submitted", "Interview scheduled", "Decision pending"].includes(status));
  });
}
