"use client";

import { usePathname } from "next/navigation";
import { Art } from "./art";

// Path prefix, illustration, colour tone. The first match wins.
const scenes: [string, string, string][] = [
  ["/scholarships/family-shortlist", "family", "rose"], ["/scholarships", "", ""], ["/compare", "chart", "blue"],
  ["/countries", "globe", "blue"], ["/universities", "campus", "amber"], ["/programs", "study", "violet"], ["/disciplines", "study", "violet"],
  ["/my-matches", "profile", "teal"], ["/family/preparation", "journey", "amber"], ["/family", "family", "rose"], ["/planner", "wallet", "green"],
  ["/applications", "people", "blue"], ["/documents", "documents", "amber"], ["/calendar", "calendar", "violet"],
  ["/notifications", "bell", "rose"], ["/bookmarks", "bookmark", "amber"],
  ["/profile", "profile", "blue"], ["/settings", "profile", "violet"], ["/owner", "profile", "teal"], ["/admin", "lost", "blue"],
  ["/ielts/listening", "headphones", "blue"], ["/ielts/reading", "book", "teal"], ["/ielts/writing", "pen", "amber"],
  ["/ielts/speaking", "mic", "rose"], ["/ielts/mock-tests", "timer", "violet"], ["/ielts/pathway", "journey", "violet"],
  ["/ielts/study-plan", "calendar", "violet"], ["/ielts/progress", "chart", "violet"], ["/ielts/resources", "book", "violet"],
  ["/ielts/ai-tools", "mic", "violet"], ["/ielts/vocabulary", "book", "teal"], ["/ielts/grammar", "pen", "amber"],
  ["/ielts/pronunciation", "mic", "rose"], ["/ielts", "headphones", "violet"],
];

/** Decorative header art for list and workspace pages. Detail pages keep their own headers. */
export function PageArt() {
  const path = usePathname();
  const match = scenes.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`));
  const detail = /^\/(countries|universities|programs)\/./.test(path);
  if (!match?.[1] || detail) return null;
  return <div className="page-art" data-tone={match[2]} aria-hidden="true"><Art name={match[1]} /></div>;
}
