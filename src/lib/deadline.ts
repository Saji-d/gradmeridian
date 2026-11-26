import { daysBetween, dhakaDate, formatDate, siteZone, zoneClock, zonedInstant } from "./format-date.ts";
import type { Scholarship } from "./scholarship-schema.ts";

type Cycle = Scholarship["cycle"];

function instantOf(cycle: Cycle) {
  return cycle?.closes && cycle.closesTime && cycle.timeZone
    ? zonedInstant(cycle.closes, cycle.closesTime, cycle.timeZone) : null;
}

export function deadlinePassed(cycle: Cycle, now: Date) {
  if (cycle?.confirmedClosed) return true;
  if (!cycle?.closes) return false;
  const instant = instantOf(cycle);
  if (instant) return now >= instant;
  if (cycle.timeZone) return zoneClock(now, cycle.timeZone).date > cycle.closes;
  // No time or zone is published, so wait until the date has ended everywhere (UTC-12).
  return now.getTime() >= Date.parse(cycle.closes + "T12:00:00Z") + 86_400_000;
}

/** Ordering key only. A date without a time is never displayed with one. */
export function deadlineOrder(cycle: Cycle, now: Date) {
  if (!cycle?.closes || deadlinePassed(cycle, now)) return Number.MAX_SAFE_INTEGER;
  return (instantOf(cycle) ?? new Date(cycle.closes + "T23:59:59+06:00")).getTime();
}

export function countdown(cycle: Cycle, now: Date) {
  if (!cycle?.closes || deadlinePassed(cycle, now)) return null;
  const instant = instantOf(cycle);
  const days = daysBetween(dhakaDate(now), instant ? dhakaDate(instant) : cycle.closes);
  if (days < 0) return "Date has passed in Bangladesh; check the provider’s time";
  if (days === 0) return "Closes today";
  return `${days} ${days === 1 ? "day" : "days"} left`;
}

export function describeDeadline(cycle: Cycle) {
  if (!cycle?.closes) return null;
  const published = formatDate(cycle.closes);
  const instant = instantOf(cycle);
  if (instant) {
    const local = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: siteZone }).format(instant);
    return `${local} Dhaka time (provider: ${published}, ${cycle.closesTime} ${cycle.timeZone})`;
  }
  return `${published} (${cycle.timeZone ? `${cycle.timeZone} date` : "provider’s date"}; no closing time recorded)`;
}

export function applicationWindow(item: Pick<Scholarship, "cycle">, now: Date) {
  const { cycle } = item;
  if (deadlinePassed(cycle, now)) return "Recorded cycle closed";
  if (cycle?.tentative) return "Tentative dates";
  const today = dhakaDate(now);
  if (cycle?.closes && !instantOf(cycle) && today >= cycle.closes) return "Closing date reached, check the time";
  if (cycle?.opens && cycle.opens > today) return "Scheduled";
  if (cycle?.opens && cycle.closes) return "Within recorded dates";
  return "Window unconfirmed";
}
