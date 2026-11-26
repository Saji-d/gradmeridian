import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { formatDate } from "@/lib/format-date";

export function Verify({ date }: { date: string }) {
  return <p className="verified"><span aria-hidden="true" />Sources checked <time dateTime={date}>{formatDate(date)}</time></p>;
}

export function Crumbs({ items }: { items: [string, string][] }) {
  return <nav aria-label="Breadcrumb"><ol className="crumbs">{items.map(([href, label]) =>
    <li key={href}><Link href={href} prefetch={false}>{label}</Link></li>)}</ol></nav>;
}

export function Heading({ title, description, date }: { title: string; description?: string; date?: string }) {
  return <header className="page-heading">
    <h1>{title}</h1>
    {description && <p>{description}</p>}
    {date && <Verify date={date} />}
  </header>;
}

export function Row({ title, href, external, meta, children, nested }: {
  title: string; href: string; external?: boolean; meta?: string; children?: ReactNode; nested?: boolean;
}) {
  const Title = nested ? "h3" : "h2";
  const Icon = external ? ArrowUpRight : ArrowRight;
  return <article className="row">
    {meta && <p className="row-meta">{meta}</p>}
    <Title className="row-title">{external ? <a href={href}>{title}<Icon size={17} aria-hidden="true" /></a>
      : <Link href={href} prefetch={false}>{title}<Icon size={17} aria-hidden="true" /></Link>}</Title>
    {children && <div className="row-copy">{children}</div>}
  </article>;
}

export function Sources({ items }: { items: {url: string; covers: string}[] }) {
  return <section className="detail-section">
    <h2>Sources</h2>
    <ul className="sources">{items.map(({ url, covers }, index) => <li key={`${url}-${index}`}><a href={url}>{covers} <span className="host">({new URL(url).hostname})</span></a></li>)}</ul>
  </section>;
}

export function Facts({ items }: { items: [string, ReactNode][] }) {
  return <dl className="facts">{items.map(([label, value]) => <div key={label}>
    <dt>{label}</dt><dd>{value ?? "Not verified"}</dd>
  </div>)}</dl>;
}

export function TextList({ items }: { items: string[] }) {
  return items.length ? <ul>{items.map((value, index) => <li key={index}>{value}</li>)}</ul> : <p>Not documented in this catalogue.</p>;
}
