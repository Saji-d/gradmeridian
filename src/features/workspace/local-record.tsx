"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { useAccountMode } from "@/features/sync/account";
import { recordName } from "@/features/sync/records";
import * as store from "@/features/sync/store";
import { replacedEvent } from "./undo";
import type { ZodType } from "zod";
import { Button } from "@/components/ui/button";

export function downloadFile(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Browser storage for visitors; the account, held in memory, for the signed-in owner. */
export function useLocalRecord<T>(key: string, schema: ZodType<T>, empty: T) {
  const mode = useAccountMode();
  const name = recordName(key);
  const account = mode !== "browser" && name ? name : undefined;
  const [record, setRecord] = useState<T>();
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (account) return;
    function refresh() {
      try {
        const raw = localStorage.getItem(key);
        setRecord(raw === null ? empty : schema.parse(JSON.parse(raw)));
        setStatus("");
      } catch {
        setRecord(empty);
        setStatus("Saved data could not be loaded. You can restore a backup or clear the saved data.");
      }
    }
    refresh();
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) refresh();
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, [key, schema, empty, account]);

  function save(update: (previous: T) => T) {
    if (account) return store.change(account, empty, update);
    try {
      const raw = localStorage.getItem(key);
      const previous = raw === null ? empty : schema.parse(JSON.parse(raw));
      const next = schema.parse(update(previous));
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new StorageEvent("storage", { key }));
      setRecord(next);
      setStatus("Saved in this browser.");
      return true;
    } catch {
      setStatus("Could not save. Check browser storage and the record limits.");
      return false;
    }
  }

  async function restore(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || !window.confirm("Replace existing data in this workspace with this backup?")) return;
    try {
      if (file.size > 5_000_000) throw new Error("Backup too large");
      const next = schema.parse(JSON.parse(await file.text()));
      window.dispatchEvent(new Event(replacedEvent));
      if (account) {
        if (!store.change(account, empty, () => next)) throw new Error("Not saved");
        return;
      }
      localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new StorageEvent("storage", { key }));
      setRecord(next);
      setStatus("Backup restored.");
    } catch {
      setStatus("Could not restore this backup. Check its format, size and available storage.");
    }
  }

  function clear() {
    if (!window.confirm(account ? "Clear this data from your account on every device?" : "Clear all saved data in this workspace?")) return;
    window.dispatchEvent(new Event(replacedEvent));
    if (account) {
      store.change(account, empty, () => empty);
      return;
    }
    try {
      localStorage.removeItem(key);
      window.dispatchEvent(new StorageEvent("storage", { key }));
      setRecord(empty);
      setStatus("Saved data cleared.");
    } catch {
      setStatus("Could not clear saved data.");
    }
  }

  // Export what is stored, even if it no longer validates, so it can be rescued.
  function backup() {
    if (account) return JSON.stringify(store.entry(account).value ?? empty, null, 2);
    try {
      return localStorage.getItem(key) ?? JSON.stringify(record, null, 2);
    } catch {
      return JSON.stringify(record, null, 2);
    }
  }

  if (account) {
    const saved = store.entry(account);
    return { record: mode === "account" ? (saved.value ?? empty) as T : undefined, status: saved.status, save, restore, clear, backup, account: true };
  }
  return { record, status, save, restore, clear, backup, account: false };
}

export function LocalBackup<T>({ storage, name }: { storage: ReturnType<typeof useLocalRecord<T>>; name: string }) {
  return <>
    <p role="status">{storage.status}</p>
    <details className="workspace-panel">
      <summary>{storage.account ? "Saved data and backup" : "Browser data and backup"}</summary>
      <div className="workspace-form">
        <p>{storage.account ? "Saved to your private account and loaded on any device you sign in on. Keep your backup private."
          : "Data stays in this browser. Anyone using this browser profile can access it. Keep your backup private."}</p>
        <Button type="button" variant="outline" disabled={!storage.record} onClick={() => downloadFile(name + ".json",
          new Blob([storage.backup()], { type: "application/json" }))}>Export backup</Button>
        <label>Import backup<input type="file" accept=".json,application/json" disabled={!storage.record} onChange={storage.restore} /></label>
        <Button type="button" variant="outline" disabled={!storage.record} onClick={storage.clear}>Clear saved data</Button>
      </div>
    </details>
  </>;
}
