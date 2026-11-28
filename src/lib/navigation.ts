import {
  Archive, Banknote, Bell, BookOpen, HeartHandshake, Building2, CalendarDays, ClipboardCheck, FileText, Globe2,
  ChartNoAxesColumn, GraduationCap, Headphones, LayoutDashboard, LibraryBig, MapPin, Mic, PenLine, Sparkles, Trophy,
} from "lucide-react";

export const studyNav = [
  { href: "/", label: "Overview", icon: LayoutDashboard },
  { href: "/scholarships", label: "Scholarships", icon: Trophy },
  { href: "/countries", label: "Countries", icon: MapPin },
  { href: "/universities", label: "Universities", icon: Building2 },
  { href: "/programs", label: "Programs", icon: GraduationCap },
  { href: "/family", label: "Spouse and visas", icon: HeartHandshake },
  { href: "/planner", label: "Financial planner", icon: Banknote },
];

export const studyWorkspace = [
  { href: "/calendar", label: "Calendar", icon: CalendarDays },
  { href: "/applications", label: "Applications", icon: FileText },
  { href: "/documents", label: "Documents", icon: ClipboardCheck },
  { href: "/notifications", label: "Reminders", icon: Bell },
  { href: "/bookmarks", label: "Bookmarks", icon: Archive },
];

export const skillNav = [
  { href: "/ielts/listening", label: "Listening", icon: Headphones, id: "listening" as const },
  { href: "/ielts/reading", label: "Reading", icon: BookOpen, id: "reading" as const },
  { href: "/ielts/writing", label: "Writing", icon: PenLine, id: "writing" as const },
  { href: "/ielts/speaking", label: "Speaking", icon: Mic, id: "speaking" as const },
];

export const ieltsNav = [
  { href: "/ielts", label: "Overview", icon: LayoutDashboard },
  ...skillNav,
];

export const ieltsPractice = [
  { href: "/ielts/pathway", label: "Learning pathway", icon: BookOpen },
  { href: "/ielts/study-plan", label: "Study plan", icon: CalendarDays },
  { href: "/ielts/progress", label: "Progress", icon: ChartNoAxesColumn },
  { href: "/ielts/resources", label: "Resources", icon: LibraryBig },
  { href: "/ielts/mock-tests", label: "Mock tests", icon: ClipboardCheck },
  { href: "/ielts/ai-tools", label: "AI tools", icon: Sparkles },
];

export const modules = [
  { href: "/", label: "Study Abroad", icon: Globe2 },
  { href: "/ielts", label: "IELTS Academy", icon: BookOpen },
];
