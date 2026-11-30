"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { playSound } from "@/lib/sound";

/** Shows one server-rendered section at a time. Without scripting every section stays on the page. */
export function DossierTabs({ tabs, children }: { tabs: [string, string][]; children: ReactNode }) {
  const [active, setActive] = useState<string>();
  const panels = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A link to any element inside a section opens that section.
    const follow = () => {
      const target = location.hash && panels.current?.querySelector(`#${CSS.escape(location.hash.slice(1))}`);
      const tab = target ? target.closest("[data-tab]")?.getAttribute("data-tab") : undefined;
      setActive((current) => tab ?? current ?? tabs[0][0]);
      if (target) requestAnimationFrame(() => target.scrollIntoView({ block: "nearest" }));
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => window.removeEventListener("hashchange", follow);
  }, [tabs]);

  useEffect(() => {
    panels.current?.querySelectorAll<HTMLElement>("[data-tab]").forEach((panel) => {
      const name = panel.getAttribute("data-tab")!;
      panel.hidden = active !== undefined && name !== active;
      panel.setAttribute("role", "tabpanel");
      panel.setAttribute("aria-labelledby", `tab-${name}`);
    });
  }, [active]);

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = tabs[(tabs.findIndex(([id]) => id === active) + step + tabs.length) % tabs.length][0];
    setActive(next);
    playSound({ tab: tabs.findIndex(([id]) => id === next) });
    document.getElementById(`tab-${next}`)?.focus();
  }

  return <div className="dossier-tabs">
    <div className="tab-bar" role="tablist" aria-label="Award sections" onKeyDown={move}>
      {tabs.map(([id, label]) => <button key={id} type="button" role="tab" id={`tab-${id}`}
        aria-selected={active === id} tabIndex={active === id || active === undefined ? 0 : -1}
        onClick={() => setActive(id)}>{label}</button>)}
    </div>
    <div ref={panels}>{children}</div>
  </div>;
}
