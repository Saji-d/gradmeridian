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

/** Plain wording for the window values that filters and links use. */
export const windowLabels: Record<string, string> = {
  "Recorded cycle closed": "Closed",
  "Tentative dates": "Dates are tentative",
  "Closing date reached, check the time": "Closing today, check the time",
  Scheduled: "Opens later",
  "Within recorded dates": "Open",
  "Window unconfirmed": "Dates not confirmed",
};

/** The deadline in a few words, in Dhaka time only when the provider published a time. */
export function shortDeadline(cycle: Cycle) {
  if (!cycle?.closes) return null;
  const instant = instantOf(cycle);
  if (!instant) return `${formatDate(cycle.closes)}, time not published`;
  return `${new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: siteZone }).format(instant)} Dhaka`;
}

/** The Dhaka month of a deadline that has not passed, as YYYY-MM. */
export function deadlineMonth(cycle: Cycle, now: Date) {
  if (!cycle?.closes || deadlinePassed(cycle, now)) return null;
  const instant = instantOf(cycle);
  return (instant ? dhakaDate(instant) : cycle.closes).slice(0, 7);
}

export function monthName(month: string, style: "short" | "long" = "long") {
  return new Intl.DateTimeFormat("en-GB", { month: style, year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
}
