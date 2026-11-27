"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Moon, Settings, Target, Sun, UserRound, LogIn } from "lucide-react";
import type { ReactNode } from "react";
import { JumpPalette } from "./jump-palette";
import { ieltsNav, ieltsPractice, modules, studyNav, studyWorkspace } from "@/lib/navigation";

function toggleTheme() {
  const root = document.documentElement;
  const dark = root.dataset.theme
    ? root.dataset.theme === "dark"
    : window.matchMedia("(prefers-color-scheme: dark)").matches;
  const theme = dark ? "light" : "dark";
  root.dataset.theme = theme;
  try {
    localStorage.setItem("gradmeridian-theme", theme);
  } catch {
    // The theme remains usable when browser storage is unavailable.
  }
}

type NavItem = (typeof studyNav)[number];

function SidebarLinks({ items, path }: { items: readonly NavItem[]; path: string }) {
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
    ? [["Overview and practice", mainLinks], ["Study and resources", otherLinks]] as const
    : [
      ["Explore", [...mainLinks.filter(({ href }) => href !== "/family" && href !== "/planner"), matches]],
      ["Plan your move", mainLinks.filter(({ href }) => href === "/family" || href === "/planner")],
      ["Application workspace", otherLinks],
    ] as const;
  const settings = [
    { href: "/profile", label: "Profile", icon: UserRound },
    { href: "/settings", label: "Settings", icon: Settings },
    { href: "/owner", label: "Owner account", icon: LogIn },
  ];

  const location = [...groups.flatMap(([, links]) => links), ...settings].find(({ href }) =>
    path === href || (href !== "/" && href !== "/ielts" && path.startsWith(href + "/")));

  return <>
    <a href="#main" className="skip">Skip to content</a>
    <header className="top">
      <Link href="/" prefetch={false} className="wordmark">
        {/* The fixed-size local SVG needs no optimizer or inline styles. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/meridian.svg" alt="" width={36} height={36} />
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
        <button type="button" className="theme" aria-label="Switch color theme" onClick={toggleTheme}>
          <Moon size={18} className="moon" aria-hidden="true" />
          <Sun size={18} className="sun" aria-hidden="true" />
        </button>
      </div>
    </header>
    <div className="shell">
      <aside className="sidebar">
        <nav aria-label={isIelts ? "IELTS navigation" : "Study Abroad navigation"}>
          {[...groups, ["Account", settings] as const].map(([label, items]) => <div className="nav-group" key={label}>
            <p className="nav-label">{label}</p>
            <SidebarLinks items={items} path={path} />
          </div>)}
        </nav>
      </aside>
      <details className="mobile-nav" key={path}>
        <summary data-location={location?.label} aria-label={`${modules[isIelts ? 1 : 0].label} menu`}>
          {modules[isIelts ? 1 : 0].label} menu <ChevronDown size={17} aria-hidden="true" />
        </summary>
        <nav aria-label="Mobile section navigation" onClick={(event) => {
          if ((event.target as Element).closest("a")) event.currentTarget.closest("details")?.removeAttribute("open");
        }}>
          {([...groups, ["Account", settings] as const]).map(([label, items]) => <div key={label} role="group" aria-label={label}>
            <p className="nav-label" aria-hidden="true">{label}</p>
            <SidebarLinks items={items} path={path} />
          </div>)}
        </nav>
      </details>
      <main id="main" tabIndex={-1} className={isIelts ? "content academy" : "content"}>{children}</main>
    </div>
  </>;
}
