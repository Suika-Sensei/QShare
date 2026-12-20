import { useSyncExternalStore } from "react";
import { createStore } from "@/platform";
import { lockReady } from "@/hooks/useAppLock";
import type { ShareProfile } from "@/protocol/qshareProtocol";

/** What a scanned code holds */
export interface ScanResult {
  /** JSON list of contacts for a QShare code, otherwise the text of the code */
  text: string;
  /** True only for QShare codes */
  isShare: boolean;
  author?: ShareProfile;
  /** Shown when a part of the code needs a newer app version */
  notice: "newer" | "partial" | null;
  /** Debug builds only: the text of the code as the camera read it */
  raw?: string;
}

export interface ScanEntry extends ScanResult {
  /** When it was scanned, ms */
  at: number;
  /** Written by the person who scanned */
  note?: string;
}

/** Older scans make room for new ones */
const LIMIT = 100;

const store = createStore("scan-history.json");
let entries: ScanEntry[] = [];
const listeners = new Set<() => void>();

function set(next: ScanEntry[]) {
  entries = next;
  listeners.forEach((listener) => listener());
}

const loaded = lockReady
  .then(() => store.get<ScanEntry[]>("entries"))
  .then((saved) => saved && set(saved))
  .catch(console.error);

// every change waits for the saved list, so that nothing is written over it
function change(edit: (list: ScanEntry[]) => ScanEntry[]) {
  return loaded.then(async () => {
    set(edit(entries));
    await store.set("entries", entries);
    await store.save();
  });
}

/** The same code scanned again moves to the top */
export const addScan = (result: ScanResult) =>
  change((list) =>
    [
      {
        ...result,
        at: Date.now(),
        note: list.find((entry) => entry.text === result.text)?.note,
      },
      ...list.filter((entry) => entry.text !== result.text),
    ].slice(0, LIMIT),
  );

export const removeScan = (at: number) =>
  change((list) => list.filter((entry) => entry.at !== at));

export const setNote = (at: number, note: string) =>
  change((list) =>
    list.map((entry) => (entry.at === at ? { ...entry, note } : entry)),
  );

export const clearScans = () => change(() => []);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useScanHistory = () =>
  useSyncExternalStore(subscribe, () => entries);
