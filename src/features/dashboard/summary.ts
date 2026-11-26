import { applicationEvents, documentTypes, statuses, type ApplicationsRecord } from "../applications/record.ts";
import { schedule, type StudyRecord } from "../ielts/study-record.ts";

const finished = ["Accepted", "Rejected", "Withdrawn"];
const sent = ["Submitted", "Interview scheduled", "Decision pending"];

/** Deadlines of applications that still have to be sent, earliest first. Missed ones stay listed. */
export function applicationDeadlines({ applications }: ApplicationsRecord) {
  const open = applications.filter(({ status }) => !finished.includes(status) && !sent.includes(status));
  return applicationEvents(open).filter(({ key }) => key.endsWith("-deadline"))
    .map(({ id, date }) => ({ id, date, name: open.find((entry) => entry.id === id)!.name }));
}

export function statusCounts({ applications }: ApplicationsRecord) {
  return statuses.map((status) => ({ status, count: applications.filter((entry) => entry.status === status).length }))
    .filter(({ count }) => count > 0);
}

/** Documents that an unfinished, unsent application asks for and the checklist does not mark as prepared. */
export function pendingDocuments({ applications, documents }: ApplicationsRecord) {
  const wanted = applications.filter(({ status }) => !finished.includes(status) && !sent.includes(status))
    .flatMap(({ required }) => required);
  return documentTypes.filter((document) => wanted.includes(document) && !documents.includes(document));
}

/** The next unticked day of the saved plan, "finished" when none is left, or null without a plan. */
export function nextStudyDay({ plan, completed }: StudyRecord, today: string) {
  if (!plan) return null;
  return schedule(plan).flat().find(({ date }) => date >= today && !completed.includes(date)) ?? "finished";
}
