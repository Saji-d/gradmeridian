"use client";

import { mergePlannerRecovery, plannerSchema } from "../planner/record";
import { deviceKey, loadRecords, saveRecord } from "./actions";
import { canonical, merge3 } from "./merge3";
import * as outbox from "./outbox";
import { emptyRecords, recordNames, recordSchemas, type RecordName, type Stored } from "./records";

// The signed-in owner's records, held in page memory only. Nothing here touches browser storage.
type Update = (previous: unknown) => unknown;
type Entry = { value: unknown; empty: unknown; stored: Stored | null; pending: Update[]; sending: boolean; status: string; unreadable: boolean; failed: boolean; durable: boolean };
export type Phase = "loading" | "account" | "unavailable" | "error";

const fresh = (): Entry => ({ value: undefined, empty: undefined, stored: null, pending: [], sending: false, status: "", unreadable: false, failed: false, durable: true });
const entries = Object.fromEntries(recordNames.map((name) => [name, fresh()])) as Record<RecordName, Entry>;
let phase: Phase = "loading";
let version = 0;
let plannerAvailable = false;
let onSignedOut = () => {};
let unlocked = false;
let recovering: Promise<void> | undefined;
let clashed: outbox.Found[] = [];
let rejected = 0;
const handled = new Set<string>();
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
export const recordAvailable = (name: RecordName) => name !== "planner" || plannerAvailable;
export const entry = (name: RecordName) => entries[name];
export const unsaved = () => recordNames.some((name) => entries[name].pending.length > 0);
export const failed = () => recordNames.some((name) => entries[name].failed);
/** Whether every unsent change is also on this device's disk, so closing the page cannot lose it. */
export async function keptOnDevice() {
  const written = await Promise.all(recordNames.filter((name) => entries[name].pending.length).map((name) => persist(name)));
  const kept = written.every(Boolean);
  for (const name of recordNames) entries[name].durable = kept || !entries[name].pending.length;
  return kept;
}
/** Recovered changes that clash with newer saved ones, waiting for the owner to look at them. */
export const clashes = () => clashed;

export function dismissClashes() {
  for (const { id } of clashed) void outbox.forget(id);
  clashed = [];
  emit();
}

// The unsent state of a record, or nothing once the account holds it.
async function persist(name: RecordName) {
  const target = entries[name];
  if (!target.pending.length) return outbox.sent(name);
  const written = await outbox.keep(name, { base: target.stored?.record ?? emptyRecords[name], value: target.value });
  if (target.durable !== written) {
    target.durable = written;
    emit();
  }
  return written;
}
export const allDurable = () => recordNames.every((name) => !entries[name].pending.length || entries[name].durable);

/** Applies changes left behind by a closed page on top of what the account holds now. */
async function recover() {
  if (!unlocked) {
    const secret = await deviceKey().catch(() => null);
    if (!secret) return;
    await outbox.unlock(secret);
    unlocked = true;
    for (const name of recordNames) {
      if (entries[name].pending.length) await persist(name);
    }
  }
  await outbox.exclusively(async () => {
    for (const found of await outbox.abandoned()) {
      const { id, name, base, value } = found;
      if (handled.has(id) || !recordAvailable(name) || entries[name].unreadable) continue;
      handled.add(id);
      let clash = false;
      const before = rejected;
      // Runs again if another device saves first, so a clash that appears then is still noticed.
      const apply = (previous: unknown) => {
        const result = name === "planner"
          ? mergePlannerRecovery(plannerSchema.parse(base), plannerSchema.parse(value), plannerSchema.parse(previous ?? emptyRecords.planner))
          : merge3(base, value, previous ?? emptyRecords[name]);
        clash ||= result.clashes.length > 0;
        return result.value;
      };
      const current = entries[name].value ?? emptyRecords[name];
      if (canonical(apply(current)) !== canonical(current)) {
        // The original stays on the device until the account has accepted the change.
        if (!change<unknown>(name, undefined, apply)) clash = true;
        else if (!await settled()) continue;
      }
      if (clash || rejected !== before) clashed = [...clashed, found];
      else await outbox.forget(id);
    }
  });
  emit();
}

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

/** Reads every record from the account, reporting whether it did. Records with unsaved changes are left as they are. */
export async function refresh(signedOut?: () => void) {
  if (signedOut) onSignedOut = signedOut;
  const result = await loadRecords().catch(() => ({ state: "error" as const }));
  if (result.state === "signed-out") {
    onSignedOut();
    return false;
  }
  if (result.state === "account") {
    plannerAvailable = result.plannerAvailable;
    for (const name of recordNames) {
      if (!entries[name].pending.length) accept(name, result.records[name] ?? null);
    }
    phase = "account";
    recovering ??= recover().finally(() => { recovering = undefined; });
  } else if (phase !== "account") {
    phase = result.state;
  }
  emit();
  return result.state === "account";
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
      void persist(name);
      target.status = target.pending.length ? "Saving…" : "Saved to your account.";
    } else if (result.state === "conflict" && conflicts++ < 3) {
      // Another device saved first: apply these changes again on top of its copy.
      const changes = target.pending;
      accept(name, result.stored);
      if (target.unreadable) break;
      const mine = value;
      try {
        target.value = changes.reduce((current, update) => recordSchemas[name].parse(update(current)), target.value);
      } catch {
        // The combined record breaks a limit. The unsent version is offered for download and its device copy stays.
        rejected += 1;
        clashed = [...clashed, { id: outbox.rowId(name), name, base: null, value: mine }];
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
  if (phase !== "account" || !recordAvailable(name) || target.unreadable) return false;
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
  void persist(name);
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
  outbox.lock();
  unlocked = false;
  clashed = [];
  handled.clear();
  for (const name of recordNames) entries[name] = fresh();
  phase = "loading";
  plannerAvailable = false;
  emit();
}
