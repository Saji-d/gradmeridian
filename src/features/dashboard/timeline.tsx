import { daysBetween } from "@/lib/format-date";

// A planning guide for an autumn 2028 start. These are not published dates.
const phases = [
  { name: "Prepare", span: "now to Aug 2027", from: "2026-11-01", to: "2027-09-01" },
  { name: "Apply", span: "Sep 2027 to Mar 2028", from: "2027-09-01", to: "2028-04-01" },
  { name: "Offers and visa", span: "Apr to Aug 2028", from: "2028-04-01", to: "2028-09-01" },
];

export function JourneyTimeline({ today }: { today: string }) {
  const months = Math.max(0, Math.round(daysBetween(today, "2028-09-01") / 30.44));
  return <div className="journey">
    <p className="journey-count"><strong>{months}</strong> months to an autumn 2028 start</p>
    <ol>{phases.map(({ name, span, from, to }) => {
      const total = daysBetween(from, to);
      const spent = Math.min(total, Math.max(0, daysBetween(from, today)));
      const current = today >= from && today < to;
      return <li key={name} aria-current={current ? "step" : undefined}>
        <progress value={spent} max={total} aria-label={`${name}: time elapsed`} />
        <strong>{name}</strong><span>{span}</span>
      </li>;
    })}</ol>
    <p className="journey-note">Planning guide only. Check each call for its confirmed dates.</p>
  </div>;
}
