"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Moon, Settings, Target, Sun, UserRound, LogIn, Menu, LayoutDashboard, Trophy, BookOpen, AudioLines } from "lucide-react";
import type { ReactNode } from "react";
import { PageArt } from "./page-art";
import { JumpPalette } from "./jump-palette";
import { SoundToggle } from "./sound-controls";
import { ieltsNav, ieltsPractice, modules, studyNav, studyWorkspace } from "@/lib/navigation";

function toggleTheme(event: React.MouseEvent<HTMLButtonElement>) {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = dark ? "light" : "dark";
  const apply = () => {
    root.dataset.theme = theme;
    try {
      localStorage.setItem("gradmeridian-theme", theme);
    } catch {
      // The theme remains usable when browser storage is unavailable.
    }
  };
  if (!document.startViewTransition || !CSS.supports("selector(:active-view-transition-type(theme))")
    || root.dataset.motion === "reduced"
    || window.matchMedia("(prefers-reduced-motion: reduce)").matches
    || window.matchMedia("(forced-colors: active)").matches) {
    apply();
    return;
  }
  const { x, y, width, height } = event.currentTarget.getBoundingClientRect();
  const centre = `${x + width / 2}px ${y + height / 2}px`;
  const radius = Math.hypot(window.innerWidth, window.innerHeight);
  // Clips the incoming snapshot before its first frame, so the new theme never flashes in full.
  // Set through the CSSOM, which the content security policy allows.
  root.style.setProperty("--theme-origin", `circle(0px at ${centre})`);
  const transition = document.startViewTransition({ update: apply, types: ["theme"] });
  void transition.ready.then(() => {
    root.animate({ clipPath: [`circle(0px at ${centre})`, `circle(${radius}px at ${centre})`] }, {
      duration: 600, easing: "cubic-bezier(.65, 0, .35, 1)", fill: "forwards",
      pseudoElement: "::view-transition-new(root)",
    });
  }).catch(() => { /* A superseded transition still applies the theme. */ });
}

type NavItem = (typeof studyNav)[number];

function toggleMotion() {
  const root = document.documentElement;
  const reduced = root.dataset.motion !== "reduced";
  if (reduced) root.dataset.motion = "reduced";
  else delete root.dataset.motion;
  try { localStorage.setItem("gradmeridian-motion", reduced ? "reduced" : "system"); } catch {}
}

function RouteLinks({ items, path }: { items: readonly NavItem[]; path: string }) {
  return items.map(({ href, label, icon: Icon }) => {
    const exact = path === href;
    const current = exact || (href !== "/" && href !== "/ielts" && path.startsWith(href + "/"));
    return <Link key={href} href={href} prefetch={false} aria-current={exact ? "page" : current ? "location" : undefined}>
      <Icon size={17} aria-hidden="true" /> {label}
    </Link>;
  });
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const isIelts = path === "/ielts" || path.startsWith("/ielts/");
  const mainLinks = isIelts ? ieltsNav : studyNav;
  const otherLinks = isIelts ? ieltsPractice : studyWorkspace;
  const matches = { href: "/my-matches", label: "My Matches", icon: Target };
  const groups = isIelts
    ? [["Study tools", otherLinks]] as const
    : [
      ["Plan your move", mainLinks.filter(({ href }) => href === "/family" || href === "/planner")],
      ["Application workspace", otherLinks],
    ] as const;
  const primary = isIelts ? mainLinks : [
    ...mainLinks.filter(({ href }) => href !== "/family" && href !== "/planner"), matches,
  ];
  const settings = [
    { href: "/profile", label: "Profile", icon: UserRound },
    { href: "/settings", label: "Settings", icon: Settings },
    { href: "/owner", label: "Owner account", icon: LogIn },
  ];

  const location = [...primary, ...groups.flatMap(([, links]) => links), ...settings].find(({ href }) =>
    path === href || (href !== "/" && href !== "/ielts" && path.startsWith(href + "/")));

  const closeMenu = (event: React.MouseEvent<HTMLElement>) => {
    if ((event.target as Element).closest("a")) event.currentTarget.closest("details")?.removeAttribute("open");
  };
  const closeOnEscape = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== "Escape") return;
    const menu = (event.target as Element).closest("details[open]");
    if (!menu) return;
    event.preventDefault();
    menu.removeAttribute("open");
    menu.querySelector("summary")?.focus();
  };
  const moduleLabel = modules[isIelts ? 1 : 0].label;

  return <>
    <a href="#main" className="skip">Skip to content</a>
    <header className="app-header" data-module={isIelts ? "ielts" : "study"}>
      <div className="app-masthead">
        <Link href="/" prefetch={false} className="wordmark">
          <svg className="brand-mark" viewBox="0 0 40 40" width={32} height={32} fill="none" aria-hidden="true">
            <rect className="brand-tile" width="40" height="40" rx="8" />
            <g className="brand-lines" strokeWidth="1.5">
              <circle cx="20" cy="20" r="12" />
              <ellipse cx="20" cy="20" rx="5" ry="12" />
              <path d="M8 20h24" />
            </g>
            <path className="brand-meridian" d="M20 5v5m0 20v5" strokeWidth="1.5" />
          </svg>
          GradMeridian
        </Link>
        <nav aria-label="Product modules" className="switch">
          {modules.map(({ href, label, icon: Icon }) => <Link key={href} href={href} prefetch={false}
            aria-current={(href === "/ielts") === isIelts ? "location" : undefined}>
            <Icon size={16} aria-hidden="true" /> {label}
          </Link>)}
        </nav>
        <div className="top-actions">
          <JumpPalette />
          <SoundToggle />
          <button type="button" className="theme" aria-label="Switch color theme" onClick={toggleTheme}>
            <Moon size={18} className="moon" aria-hidden="true" />
            <Sun size={18} className="sun" aria-hidden="true" />
          </button>
        </div>
      </div>
      <nav className="app-index" key={path} onKeyDown={closeOnEscape} aria-label={isIelts ? "IELTS navigation" : "Study Abroad navigation"}>
        <RouteLinks items={primary} path={path} />
        {[...groups, ["Account", settings] as const].map(([label, items]) => <details key={label}>
          <summary>{label}<ChevronDown size={14} aria-hidden="true" /></summary>
          <div className="index-panel" onClick={closeMenu}>
            <RouteLinks items={items} path={path} />
            {label === "Account" && <button className="motion-control" type="button" onClick={toggleMotion}><MotionLabel /></button>}
          </div>
        </details>)}
      </nav>
    </header>
    <nav className="app-dock" data-module={isIelts ? "ielts" : "study"} aria-label="Quick navigation" onKeyDown={closeOnEscape}>
      <Link href="/" prefetch={false} aria-current={path === "/" ? "page" : undefined}><LayoutDashboard size={18} aria-hidden="true" />Home</Link>
      <Link href="/scholarships" prefetch={false} aria-current={path.startsWith("/scholarships") ? "location" : undefined}><Trophy size={18} aria-hidden="true" />Funding</Link>
      <Link href="/ielts" prefetch={false} aria-current={isIelts ? "location" : undefined}><BookOpen size={18} aria-hidden="true" />IELTS</Link>
      <details className="mobile-nav" key={path} data-active={path !== "/" && !isIelts && !path.startsWith("/scholarships") || undefined}>
        <summary aria-label={`${moduleLabel} menu`}><Menu size={19} aria-hidden="true" />{moduleLabel} menu</summary>
        <nav aria-label="Mobile section navigation" onClick={closeMenu}>
          <p className="dock-location">{location?.label ?? moduleLabel}</p>
          {([[moduleLabel, primary], ...groups, ["Account", settings]] as const).map(([label, items]) => <div key={label} role="group" aria-label={label}>
            <p className="nav-label" aria-hidden="true">{label}</p>
            <RouteLinks items={items} path={path} />
          </div>)}
          <button className="motion-control" type="button" onClick={toggleMotion}><MotionLabel /></button>
        </nav>
      </details>
    </nav>
    <main id="main" tabIndex={-1} className={`content${isIelts ? " academy" : ""}`}><PageArt />{children}</main>
  </>;
}

function MotionLabel() {
  return <><AudioLines size={16} aria-hidden="true" /><span className="motion-enabled">Reduce motion</span><span className="motion-reduced">Use system motion setting</span></>;
}
