"use client";

import { Children, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

/** Renders the first few items and one button for the rest, keeping long pages short. */
export function ShowMore({ children, noun, step = 8, className }: {
  children: ReactNode; noun: string; step?: number; className?: string;
}) {
  const [all, setAll] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const items = Children.toArray(children);
  const hidden = !all && items.length > step;

  return <>
    <div ref={list} className={className}>{hidden ? items.slice(0, step) : items}</div>
    {hidden && <Button type="button" variant="outline" className="show-more" onClick={() => {
      setAll(true);
      // The button disappears, so focus moves to the first newly shown item.
      requestAnimationFrame(() => list.current?.children[step]?.querySelector<HTMLElement>("a, button, summary, input")?.focus());
    }}>Show all {items.length} {noun}</Button>}
  </>;
}
