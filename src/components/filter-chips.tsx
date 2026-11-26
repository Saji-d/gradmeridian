import Link from "next/link";
import { X } from "lucide-react";

type Query = Record<string, string | string[] | undefined>;

/** One removable chip per filter in the address, each linking to the same list without it. */
export function FilterChips({ path, query, labels }: {
  path: string; query: Query; labels: Record<string, [label: string, display?: (value: string) => string]>;
}) {
  const used = Object.keys(labels).flatMap((name) => {
    const value = query[name];
    return typeof value === "string" && value.trim() ? [[name, value] as const] : [];
  });
  if (!used.length) return null;
  const without = (name: string) => {
    const next = new URLSearchParams(used.filter(([key]) => key !== name) as [string, string][]);
    return next.size ? `${path}?${next}` : path;
  };

  return <ul className="chips" aria-label="Active filters">
    {used.map(([name, value]) => {
      const [label, display = (text: string) => text] = labels[name];
      return <li key={name}><Link className="chip" prefetch={false} href={without(name)}>
        <span className="sr-only">Remove filter </span>{label}: {display(value)} <X size={14} aria-hidden="true" /></Link></li>;
    })}
    <li><Link className="standalone" prefetch={false} href={path}>Clear filters</Link></li>
  </ul>;
}
