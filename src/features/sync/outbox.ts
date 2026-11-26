"use client";

// Changes the account has not taken yet, kept on this device so closing the page does not lose them.
// They are encrypted with a key only the signed-in owner can fetch, so nothing readable stays after sign-out.
import type { RecordName } from "./records";

export type Unsent = { base: unknown; value: unknown };
export type Found = Unsent & { id: string; name: RecordName };
type Row = { id: string; name: RecordName; iv: Uint8Array<ArrayBuffer>; data: ArrayBuffer };

export const tab = typeof crypto === "undefined" ? "" : crypto.randomUUID();
const lockName = (id: string) => `gradmeridian-outbox-${id}`;
let key: CryptoKey | undefined;
let held = false;
let queue: Promise<unknown> = Promise.resolve();

export async function unlock(secret: string) {
  // Without Web Locks a second tab could not tell a live tab's changes from abandoned ones, so none are kept.
  if (!navigator.locks) return;
  const bytes = Uint8Array.from(atob(secret), (character) => character.charCodeAt(0));
  key = await crypto.subtle.importKey("raw", bytes, "AES-GCM", false, ["encrypt", "decrypt"]);
}

export function trackTab() {
  if (!navigator.locks || held) return;
  held = true;
  // Held for the life of the tab, so another tab does not take over changes this one is still sending.
  void navigator.locks.request(lockName(tab), () => new Promise(() => {}));
}

export function lock() {
  key = undefined;
}

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    const open = indexedDB.open("gradmeridian-outbox", 1);
    open.onupgradeneeded = () => open.result.createObjectStore("unsent", { keyPath: "id" });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const transaction = open.result.transaction("unsent", mode);
      const request = work(transaction.objectStore("unsent"));
      transaction.oncomplete = () => { open.result.close(); resolve(request.result); };
      transaction.onabort = () => { open.result.close(); reject(transaction.error); };
    };
  });
}

// Writes run one after another so an older state never lands over a newer one. Each resolves to whether it
// reached the disk: a blocked or full store must never be reported as a kept change.
function next(work: () => Promise<unknown>) {
  const done = queue.then(work).then(() => true, () => false);
  queue = done;
  return done;
}

export function keep(name: RecordName, unsent: Unsent) {
  const secret = key;
  if (!secret) return Promise.resolve(false);
  const plain = new TextEncoder().encode(JSON.stringify(unsent));
  return next(async () => {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, secret, plain);
    await run("readwrite", (store) => store.put({ id: `${tab}:${name}`, name, iv, data } satisfies Row));
  });
}

export const rowId = (name: RecordName) => `${tab}:${name}`;
export const sent = (name: RecordName) => forget(rowId(name));
export const forget = (id: string) => next(() => run("readwrite", (store) => store.delete(id)));

/** How many tabs of this site are signed in and able to hold unsent changes, or null when that cannot be known. */
export async function openTabs() {
  const held = (await navigator.locks?.query())?.held;
  return held ? held.map(({ name }) => name ?? "").filter((name) => name.startsWith(lockName("")))
    .map((name) => name.slice(lockName("").length)) : null;
}

/** One tab at a time recovers, so two cannot apply the same abandoned change. */
export function exclusively<T>(work: () => Promise<T>) {
  return navigator.locks ? navigator.locks.request("gradmeridian-recovery", work) : work();
}

/** Unsent changes left by tabs that are gone. */
export async function abandoned(): Promise<Found[]> {
  const secret = key;
  if (!secret) return [];
  try {
    const rows = await run<Row[]>("readonly", (store) => store.getAll() as IDBRequest<Row[]>);
    const live = new Set((await navigator.locks?.query())?.held?.map(({ name }) => name) ?? []);
    const found = await Promise.all(rows.map(async ({ id, name, iv, data }) => {
      const owner = id.split(":")[0];
      if (owner === tab || live.has(lockName(owner))) return null;
      try {
        const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv }, secret, data);
        return { id, name, ...JSON.parse(new TextDecoder().decode(plain)) as Unsent };
      } catch {
        // Written under another key: unreadable, and left alone.
        return null;
      }
    }));
    return found.filter((entry) => entry !== null);
  } catch {
    return [];
  }
}
