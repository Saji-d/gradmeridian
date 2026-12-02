"use client";

import Link from "next/link";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { deleteOwnerProfile, saveOwnerProfile } from "@/features/owner/actions";
import { defaultExcludedCountries, profileImportSchema, preferencesSchema, type Preferences, type Profile } from "./profile";

const key = "gradmeridian-profile";
export const signedOutKey = "gradmeridian-signed-out";
export type StoredProfile = { version: 1 | 2; profile: Profile; preferences: Preferences };
const empty: StoredProfile = { version: 2, profile: {}, preferences: preferencesSchema.parse({ excludedCountries: defaultExcludedCountries }) };

function parse(value: unknown): StoredProfile {
  const saved = profileImportSchema.parse(value);
  return { ...saved, preferences: saved.preferences ?? empty.preferences };
}

function read() {
  let raw: string | null;
  try {
    raw = localStorage.getItem(key);
  } catch {
    return { record: empty, warning: "Browser storage is blocked. Your profile cannot be loaded or saved here." };
  }
  if (raw === null) return { record: empty, warning: "" };
  try {
    return { record: parse(JSON.parse(raw)), warning: "" };
  } catch {
    return { record: empty, warning: "The saved profile is invalid or uses an unsupported version. Import a backup, save new details, or clear it in Settings." };
  }
}

type Changes = Partial<Pick<StoredProfile, "profile" | "preferences">>;

const Storage = createContext<{
  record: StoredProfile;
  revision: number;
  account: boolean;
  failure: string;
  save: (changes: Changes, replaceForm?: boolean) => Promise<boolean>;
  clear: () => Promise<boolean>;
  backup: () => string;
  browserCopy?: () => Promise<boolean>;
} | null>(null);
const AccountMode = createContext(false);

/** With `account`, the signed-in owner's record lives on the server and is never written to browser storage. */
export function ProfileStorage({ account, children }: { account?: { record: unknown }; children: ReactNode }) {
  const [loaded, setLoaded] = useState<ReturnType<typeof read> | null>(null);
  const [revision, setRevision] = useState(0);
  const [guestCopy, setGuestCopy] = useState(false);
  const [signedOut, setSignedOut] = useState(false);
  const [initial] = useState(account);
  const signedIn = Boolean(account);

  useEffect(() => {
    const refresh = () => {
      if (initial) {
        setLoaded({ record: initial.record ? parse(initial.record) : empty, warning: "" });
        const guest = read();
        setGuestCopy(guest.record !== empty && !guest.warning);
      } else {
        setLoaded(read());
      }
      setRevision((value) => value + 1);
    };
    const clearOwner = () => setSignedOut(true);
    refresh();
    const sync = (event: StorageEvent) => {
      if (initial && event.key === signedOutKey) clearOwner();
      else if (!initial && (event.key === key || event.key === null)) refresh();
    };
    let channel: BroadcastChannel | undefined;
    if (initial && typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(signedOutKey);
        channel.addEventListener("message", clearOwner);
      } catch {
        channel = undefined;
      }
    }
    const recoverOnFocus = () => {
      if (initial && !channel) window.location.reload();
    };
    // A page restored from the back-forward cache may predate a sign-out.
    const restore = (event: PageTransitionEvent) => {
      if (initial && event.persisted) clearOwner();
    };
    window.addEventListener("storage", sync);
    window.addEventListener("pageshow", restore);
    window.addEventListener("focus", recoverOnFocus);
    return () => {
      window.removeEventListener("storage", sync);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("focus", recoverOnFocus);
      channel?.close();
    };
  }, [initial]);

  // Children unmount first, so no unsaved-edit prompt can keep private details on screen.
  useEffect(() => {
    if (signedOut) window.location.reload();
  }, [signedOut]);

  // Forms remount only when their contents change from outside, so saving keeps keyboard focus.
  async function save(changes: Changes, replaceForm = false) {
    const record: StoredProfile = { ...(signedIn ? loaded?.record ?? empty : read().record), ...changes, version: 2 };
    try {
      if (signedIn) {
        if (!await saveOwnerProfile(record)) return false;
      } else {
        localStorage.setItem(key, JSON.stringify(record));
      }
    } catch {
      return false;
    }
    setLoaded({ record, warning: "" });
    if (replaceForm) setRevision((value) => value + 1);
    return true;
  }

  async function clear() {
    try {
      if (signedIn) {
        if (!await deleteOwnerProfile()) return false;
      } else {
        localStorage.removeItem(key);
      }
    } catch {
      return false;
    }
    setLoaded({ record: empty, warning: "" });
    setRevision((value) => value + 1);
    return true;
  }

  // Runs only after the owner approves it. The browser copy is removed once the account holds it.
  async function browserCopy() {
    const guest = read();
    if (guest.record === empty || !await save(guest.record, true)) return false;
    try {
      localStorage.removeItem(key);
    } catch {
      return false;
    }
    setGuestCopy(false);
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

  const failure = signedIn ? "Check your connection or sign in again." : "Browser storage is blocked or full.";

  if (signedOut) return null;
  return <AccountMode.Provider value={signedIn}>
    <Storage.Provider value={loaded && {
      record: loaded.record, revision, account: signedIn, failure, save, clear, backup,
      browserCopy: guestCopy ? browserCopy : undefined,
    }}>
      {loaded?.warning && <p className="workspace-notice" role="status">{loaded.warning}</p>}
      {children}
    </Storage.Provider>
  </AccountMode.Provider>;
}

export const useProfileStorage = () => useContext(Storage);

export function ProfilePrivacy() {
  const account = useContext(AccountMode);
  return <section className="profile-storage" aria-label="Profile storage">
    <div>
      <strong>{account ? "Owner account" : "Guest · browser only"}</strong>
      <p>{account
        ? "Your profile and destination preferences are saved privately to your account and sync across signed-in devices."
        : "Saved profile details and destination preferences stay in this browser and are visible to anyone who shares it. A temporary eligibility check keeps answers only while the page is open."}</p>
    </div>
    <Link href="/owner" prefetch={false}>{account ? "Manage account" : "Owner sign-in"}</Link>
  </section>;
}
