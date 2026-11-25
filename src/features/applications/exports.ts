import { applicationEvents, type Application } from "./record";

function csvCell(value: string) {
  const escaped = /^[=+@-]/.test(value.trimStart()) || /^[\t\r\n]/.test(value) ? "'" + value : value;
  return '"' + escaped.replaceAll('"', '""') + '"';
}

export function applicationCsv(applications: Application[]) {
  const rows = applications.map(({ name, organization, status, deadline, interview, notes, interviewNotes }) =>
    [name, organization, status, deadline, interview, notes, interviewNotes]);
  return [["Application", "Organization", "Status", "Deadline", "Interview", "Notes", "Interview notes"], ...rows]
    .map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

function fold(line: string) {
  let count = 0;
  const encode = new TextEncoder();
  let output = "";
  for (const character of line) {
    const width = encode.encode(character).length;
    if (count + width > 75) {
      output += "\r\n ";
      count = 1;
    }
    output += character;
    count += width;
  }
  return output;
}

export function applicationIcs(applications: Application[], now = new Date()) {
  const stamp = now.toISOString().replace(/[-:]|\.\d{3}/g, "");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//GradMeridian//Applications//EN",
    ...applicationEvents(applications).flatMap(({ key, name, date }) => [
      "BEGIN:VEVENT", `UID:${key}@gradmeridian.app`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${date.replaceAll("-", "")}`,
      "SUMMARY:" + name.replaceAll("\\", "\\\\").replace(/\r\n|[\r\n]/g, "\\n")
        .replaceAll(",", "\\,").replaceAll(";", "\\;"),
      "END:VEVENT",
    ]), "END:VCALENDAR"].map(fold).join("\r\n") + "\r\n";
}
