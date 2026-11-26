"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { defaultExcludedCountries, profileImportSchema, preferencesSchema, type Preferences, type Profile } from "./profile";

const key = "gradmeridian-profile";
type Record = { version: 1; profile: Profile; preferences: Preferences };
const empty: Record = { version: 1, profile: {}, preferences: preferencesSchema.parse({ excludedCountries: defaultExcludedCountries }) };

function read() {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { record: empty, warning: "Browser storage is blocked. Your profile cannot be loaded or saved here." };
  }
  if (raw === null) return { record: empty, warning: "" };
  try {
    const saved = profileImportSchema.parse(JSON.parse(raw));
    return { record: { ...saved, preferences: saved.preferences ?? empty.preferences }, warning: "" };
  } catch {
    return { record: empty, warning: "The saved profile is invalid or uses an unsupported version. Import a backup, save new details, or clear it in Settings." };
  }
}

const Storage = createContext<{
  record: Record;
  revision: number;
  save: (changes: Partial<Pick<Record, "profile" | "preferences">>, replaceForm?: boolean) => boolean;
  clear: () => boolean;
  backup: () => string;
} | null>(null);

export function ProfileStorage({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState<ReturnType<typeof read> | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const refresh = () => {
      setLoaded(read());
      setRevision((value) => value + 1);
    };
    refresh();
    const sync = (event: StorageEvent) => {
      if (event.key === key || event.key === null) refresh();
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  // Forms remount only when their contents change from outside, so saving keeps keyboard focus.
  function save(changes: Partial<Pick<Record, "profile" | "preferences">>, replaceForm = false) {
    const record = { ...read().record, ...changes };
    try {
      localStorage.setItem(key, JSON.stringify(record));
    } catch {
      return false;
    }
    setLoaded({ record, warning: "" });
    if (replaceForm) setRevision((value) => value + 1);
    return true;
  }

  function clear() {
    try {
      localStorage.removeItem(key);
    } catch {
      return false;
    }
    setLoaded({ record: empty, warning: "" });
    setRevision((value) => value + 1);
    return true;
  }

  // An unreadable saved profile is exported as it is, so it can be rescued.
  function backup() {
    const current = JSON.stringify(loaded?.record ?? empty, null, 2);
    try {
      return loaded?.warning ? localStorage.getItem(key) ?? current : current;
    } catch {
      return current;
    }
  }

  return <Storage.Provider value={loaded && { record: loaded.record, revision, save, clear, backup }}>
    {loaded?.warning && <p className="workspace-notice" role="status">{loaded.warning}</p>}
    {children}
  </Storage.Provider>;
}

export const useProfileStorage = () => useContext(Storage);

export function ProfilePrivacy() {
  return <p className="workspace-notice">Your profile and destination preferences stay in this browser.
    They are never synced and are visible to anyone using this browser profile.</p>;
}
