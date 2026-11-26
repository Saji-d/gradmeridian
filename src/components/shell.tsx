"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Moon, Settings, Target, Sun, UserRound } from "lucide-react";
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

function SidebarLinks({ items, path }: { items: NavItem[]; path: string }) {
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
  const settings = [
    { href: "/my-matches", label: "My Matches", icon: Target },
    { href: "/profile", label: "Profile", icon: UserRound },
    { href: "/settings", label: "Settings", icon: Settings },
  ];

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
          <p className="nav-label">{isIelts ? "IELTS Academy" : "Study Abroad"}</p>
          <SidebarLinks items={mainLinks} path={path} />
          <p className="nav-label secondary-label">{isIelts ? "Study and resources" : "My workspace"}</p>
          <SidebarLinks items={otherLinks} path={path} />
          <div className="sidebar-settings"><SidebarLinks items={settings} path={path} /></div>
        </nav>
      </aside>
      <details className="mobile-nav" key={path}>
        <summary>{modules[isIelts ? 1 : 0].label} menu <ChevronDown size={17} aria-hidden="true" /></summary>
        <nav aria-label="Mobile section navigation" onClick={(event) => {
          if ((event.target as Element).closest("a")) event.currentTarget.closest("details")?.removeAttribute("open");
        }}>
          {([[modules[isIelts ? 1 : 0].label, mainLinks], [isIelts ? "Study and resources" : "My workspace", otherLinks],
            ["Profile and settings", settings]] as const).map(([label, items]) => <div key={label} role="group" aria-label={label}>
            <p className="nav-label" aria-hidden="true">{label}</p>
            <SidebarLinks items={items} path={path} />
          </div>)}
        </nav>
      </details>
      <main id="main" tabIndex={-1} className="content">{children}</main>
    </div>
  </>;
}
