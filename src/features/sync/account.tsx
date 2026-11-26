"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { signedOutKey } from "@/features/profile/storage";
import { backupBrowserData } from "@/features/workspace/browser-data";
import { bookmarkBackup } from "@/components/scholarship-bookmarks";
import { mergeRecords } from "./merge";
import { recordNames, storageNames, type RecordName } from "./records";
import * as store from "./store";

const SignedIn = createContext(false);

/**
 * "browser": visitors, and an owner whose account has no record table yet.
 * Anything else is the signed-in owner, whose records never fall back to browser storage.
 */
export function useAccountMode(): "browser" | store.Phase {
  const signedIn = useContext(SignedIn);
  const version = useSyncExternalStore(store.subscribe, store.snapshot, () => 0);
  if (!signedIn) return "browser";
  // Version 0 is what React uses while hydrating. A part that hydrates after the records arrive must first match
  // the server's markup, or React keeps the stale attributes.
  const phase = version ? store.currentPhase() : "loading";
  return phase === "unavailable" ? "browser" : phase;
}

export function AccountData({ signedIn, children }: { signedIn: boolean; children: ReactNode }) {
  useEffect(() => {
    if (!signedIn) return;
    const leave = () => {
      store.clear();
      window.location.reload();
    };
    void store.refresh(leave);
    const again = () => {
      store.retry();
      void store.refresh();
    };
    const warn = (event: BeforeUnloadEvent) => {
      if (store.unsaved()) event.preventDefault();
    };
    const sync = (event: StorageEvent) => {
      if (event.key === signedOutKey) leave();
    };
    let channel: BroadcastChannel | undefined;
    try {
      channel = new BroadcastChannel(signedOutKey);
      channel.addEventListener("message", leave);
    } catch {
      // The storage event covers browsers without BroadcastChannel.
    }
    window.addEventListener("focus", again);
    window.addEventListener("online", again);
    window.addEventListener("beforeunload", warn);
    window.addEventListener("storage", sync);
    return () => {
      channel?.close();
      window.removeEventListener("focus", again);
      window.removeEventListener("online", again);
      window.removeEventListener("beforeunload", warn);
      window.removeEventListener("storage", sync);
    };
  }, [signedIn]);

  return <SignedIn.Provider value={signedIn}>{children}</SignedIn.Provider>;
}

const labels: Record<RecordName, string> = { applications: "applications and documents", bookmarks: "bookmarks", ielts: "IELTS progress" };

function readBrowser(name: RecordName) {
  return name === "bookmarks" ? bookmarkBackup() : localStorage.getItem(storageNames[name]);
}

function waiting() {
  try {
    return recordNames.filter((name) => readBrowser(name) !== null);
  } catch {
    return [];
  }
}

const canonical = (value: unknown): string => JSON.stringify(value, (_, entry) =>
  entry && typeof entry === "object" && !Array.isArray(entry)
    ? Object.fromEntries(Object.entries(entry).sort(([a], [b]) => a.localeCompare(b))) : entry);

/** Shown to the signed-in owner: loading problems, and saved work still sitting in this browser. */
export function AccountNotice() {
  const mode = useAccountMode();
  const signedIn = useContext(SignedIn);
  const [hidden, setHidden] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  if (!signedIn) return null;
  if (mode === "error") {
    return <div className="workspace-notice" role="alert">
      <p>Your saved work could not be loaded. Nothing in your account has changed.</p>
      <Button type="button" variant="outline" onClick={() => void store.refresh()}>Try again</Button>
    </div>;
  }
  if (mode !== "account") return null;
  const found = waiting();
  const report = message && <p role="status">{message}</p>;
  if (hidden || !found.length) return message ? <div className="workspace-notice">{report}</div> : null;

  async function move() {
    setBusy(true);
    setMessage("");
    try {
      await store.refresh();
      const moving = waiting();
      const local = Object.fromEntries(moving.map((name) => [name, JSON.parse(readBrowser(name)!) as unknown]));
      // Every record is checked against its limits before any is sent.
      for (const name of moving) mergeRecords(name, store.entry(name).value, local[name]);
      for (const name of moving) {
        if (!store.change<unknown>(name, undefined, (previous) => mergeRecords(name, previous, local[name]))) throw new Error("Not saved");
      }
      if (!await store.settled()) throw new Error("Not saved");
      // Read it back from the account before anything is removed here: merging again must add nothing.
      await store.refresh();
      for (const name of moving) {
        const held = store.entry(name).value;
        if (held === undefined || canonical(mergeRecords(name, held, local[name])) !== canonical(held)) throw new Error("Not verified");
      }
      const files = backupBrowserData();
      if (!window.confirm(`Your account now holds this data. Check your downloads for: ${files.join(", ")}. Remove the copy in this browser?`)) {
        setMessage("Added to your account. The copy in this browser was kept.");
        return;
      }
      for (const name of moving) localStorage.removeItem(storageNames[name]);
      for (const kind of ["scholarship", "universities", "programs"]) localStorage.removeItem(`gradmeridian.${kind}-bookmarks`);
      setMessage("Added to your account and removed from this browser.");
    } catch {
      setMessage("Could not add everything to your account. The copy in this browser was not changed.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="workspace-notice">
    <p>This browser still holds {found.map((name) => labels[name]).join(", ")} saved before you signed in.
      Adding them keeps what your account already has; a backup file is downloaded before anything is removed here.</p>
    <p className="bookmark-controls">
      <Button type="button" disabled={busy} onClick={() => void move()}>Add to my account</Button>
      <Button type="button" variant="outline" disabled={busy} onClick={() => setHidden(true)}>Not now</Button>
    </p>
    {report}
  </div>;
}
