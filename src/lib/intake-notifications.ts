import type { IntakeAnnouncement } from "./intake-preparation";

export function unreadIntakeAnnouncements(announcements: IntakeAnnouncement[], saved: string[], read: string[]) {
  const bookmarks = new Set(saved);
  const seen = new Set(read);
  return announcements.filter(({ slug, id }) => bookmarks.has(slug) && !seen.has(id));
}
