"use client";

import { loadRecords, saveRecord } from "./actions";
import { recordNames, recordSchemas, type RecordName, type Stored } from "./records";

// The signed-in owner's records, held in page memory only. Nothing here touches browser storage.
type Update = (previous: unknown) => unknown;
type Entry = { value: unknown; empty: unknown; stored: Stored | null; pending: Update[]; sending: boolean; status: string; unreadable: boolean; failed: boolean };
export type Phase = "loading" | "account" | "unavailable" | "error";

const fresh = (): Entry => ({ value: undefined, empty: undefined, stored: null, pending: [], sending: false, status: "", unreadable: false, failed: false });
const entries = Object.fromEntries(recordNames.map((name) => [name, fresh()])) as Record<RecordName, Entry>;
let phase: Phase = "loading";
let version = 0;
let onSignedOut = () => {};
const listeners = new Set<() => void>();

function emit() {
  version += 1;
  for (const listener of listeners) listener();
}

export function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const snapshot = () => version;
export const currentPhase = () => phase;
export const entry = (name: RecordName) => entries[name];
export const unsaved = () => recordNames.some((name) => entries[name].pending.length > 0);
export const failed = () => recordNames.some((name) => entries[name].failed);

function accept(name: RecordName, stored: Stored | null) {
  const target = entries[name];
  const empty = target.empty;
  target.stored = stored;
  if (!stored) {
    target.value = empty;
    target.unreadable = false;
    return;
  }
  const parsed = recordSchemas[name].safeParse(stored.record);
  target.unreadable = !parsed.success;
  target.value = parsed.success ? parsed.data : empty;
  // An unreadable record is reported and left alone, never replaced.
  target.status = parsed.success ? target.status : "This saved data could not be read, so it will not be changed.";
}

/** Reads every record from the account. Records with unsaved changes are left as they are. */
export async function refresh(signedOut?: () => void) {
  if (signedOut) onSignedOut = signedOut;
  const result = await loadRecords().catch(() => ({ state: "error" as const }));
  if (result.state === "signed-out") return onSignedOut();
  if (result.state === "account") {
    for (const name of recordNames) {
      if (!entries[name].pending.length) accept(name, result.records[name] ?? null);
    }
    phase = "account";
  } else if (phase !== "account") {
    phase = result.state;
  }
  emit();
}

async function send(name: RecordName) {
  const target = entries[name];
  if (target.sending) return;
  target.sending = true;
  target.failed = false;
  let conflicts = 0;
  while (target.pending.length) {
    const count = target.pending.length;
    const value = target.value;
    const result = await saveRecord(name, value, target.stored?.revision ?? 0).catch(() => ({ state: "error" as const }));
    if (result.state === "saved") {
      target.stored = { record: value, revision: result.revision };
      target.pending.splice(0, count);
      target.status = target.pending.length ? "Saving…" : "Saved to your account.";
    } else if (result.state === "conflict" && conflicts++ < 3) {
      // Another device saved first: apply these changes again on top of its copy.
      const changes = target.pending;
      accept(name, result.stored);
      if (target.unreadable) break;
      try {
        target.value = changes.reduce((current, update) => recordSchemas[name].parse(update(current)), target.value);
      } catch {
        target.status = "This change no longer fits the newer saved data. Reload to see it.";
        target.pending = [];
      }
    } else if (result.state === "signed-out") {
      target.pending = [];
      target.sending = false;
      return onSignedOut();
    } else {
      target.status = "Not saved to your account yet. Check the connection; it will be retried.";
      target.failed = true;
      break;
    }
    emit();
  }
  target.sending = false;
  emit();
}

export function change<T>(name: RecordName, empty: T, update: (previous: T) => T) {
  const target = entries[name];
  if (phase !== "account" || target.unreadable) return false;
  try {
    target.value = recordSchemas[name].parse(update((target.value ?? empty) as T));
  } catch {
    target.status = "Could not save. Check the record limits.";
    emit();
    return false;
  }
  target.empty = empty;
  target.pending.push(update as Update);
  target.status = "Saving…";
  emit();
  void send(name);
  return true;
}

export function retry() {
  for (const name of recordNames) {
    if (entries[name].pending.length) void send(name);
  }
}

/** Resolves true once nothing is waiting to be sent. */
export function settled() {
  return new Promise<boolean>((resolve) => {
    const check = () => {
      if (recordNames.some((name) => entries[name].sending)) return false;
      stop();
      resolve(!unsaved());
      return true;
    };
    const stop = subscribe(check);
    check();
  });
}

export function clear() {
  for (const name of recordNames) entries[name] = fresh();
  phase = "loading";
  emit();
}
