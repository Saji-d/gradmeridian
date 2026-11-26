/** The site shows "today", countdowns and instants in the owner's time zone. */
export const siteZone = "Asia/Dhaka";

/** Formats a calendar date (YYYY-MM-DD) as published, without shifting it between zones. */
export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value));
}

/** The calendar date and clock time of an instant in a zone. */
export function zoneClock(instant: Date, zone: string = siteZone) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-CA", {
    timeZone: zone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(instant).map(({ type, value }) => [type, value]));
  return { date: `${parts.year}-${parts.month}-${parts.day}`, time: `${parts.hour}:${parts.minute}` };
}

export function dhakaDate(instant = new Date()) {
  return zoneClock(instant).date;
}

export function addDays(date: string, days: number) {
  return new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);
}

export function daysBetween(from: string, to: string) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
}

/** The instant at which a wall-clock date and time occurs in a zone. */
export function zonedInstant(date: string, time: string, zone: string) {
  const wall = Date.parse(`${date}T${time}:00Z`);
  const offset = (at: number) => {
    const clock = zoneClock(new Date(at), zone);
    return Date.parse(`${clock.date}T${clock.time}:00Z`) - at;
  };
  const offsets = new Set([-36, 0, 36].map((hours) => offset(wall + hours * 3_600_000)));
  const matches = [...offsets]
    .map((offsetMilliseconds) => new Date(wall - offsetMilliseconds))
    .filter((instant) => {
      const local = zoneClock(instant, zone);
      return local.date === date && local.time === time;
    });
  if (matches.length !== 1) {
    throw new RangeError(matches.length ? "Ambiguous local time in time zone" : "Nonexistent local time in time zone");
  }
  return matches[0];
}
