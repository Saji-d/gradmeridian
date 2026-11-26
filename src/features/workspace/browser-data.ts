import { downloadFile } from "./local-record";

// Everything personal this app keeps in browser storage. The theme choice is not personal.
const keys = [
  "gradmeridian-applications-v1",
  "gradmeridian-bookmarks-v1",
  "gradmeridian.scholarship-bookmarks",
  "gradmeridian.universities-bookmarks",
  "gradmeridian.programs-bookmarks",
  "gradmeridian-ielts-v1",
  "gradmeridian-profile",
];

/** Downloads each saved record as its own file, which the matching workspace can restore. Returns the file names. */
export function backupBrowserData() {
  return keys.flatMap((key) => {
    const value = localStorage.getItem(key);
    if (value === null) return [];
    const name = `${key}.json`;
    downloadFile(name, new Blob([value], { type: "application/json" }));
    return [name];
  });
}

export function removeBrowserData() {
  for (const key of keys) localStorage.removeItem(key);
}
