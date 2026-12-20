/**
 * The same app runs in Tauri and as a plain website. Everything that needs
 * Tauri goes through here and falls back to the browser's own features
 */
import { LazyStore } from "@tauri-apps/plugin-store";
import { openUrl } from "@tauri-apps/plugin-opener";
import { getVersion } from "@tauri-apps/api/app";
import {
  checkPermissions,
  requestPermissions,
} from "@tauri-apps/plugin-barcode-scanner";
import { decryptValue, encryptValue } from "./crypto";
import { getMasterKey } from "./secureKey";

export const isTauri = "__TAURI_INTERNALS__" in window;

export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>;
  set(key: string, value: unknown): Promise<void>;
  save(): Promise<void>;
  clear(): Promise<void>;
}

/** Somebody else's data: encrypted while the app lock (`useAppLock`) is on */
const SENSITIVE = new Set([
  "contacts.json",
  "profiles.json",
  "account.json",
  "social-networks.json",
  "scan-history.json",
]);

function rawStore(name: string): KeyValueStore {
  if (isTauri) return new LazyStore(name) as unknown as KeyValueStore;

  const prefix = `${name}:`;
  return {
    async get<T>(key: string) {
      const raw = localStorage.getItem(prefix + key);
      if (raw === null) return undefined;
      try {
        return JSON.parse(raw) as T;
      } catch {
        return undefined;
      }
    },
    async set(key, value) {
      try {
        localStorage.setItem(prefix + key, JSON.stringify(value));
      } catch {
        // full (covers are large) or blocked: the app still works unsaved
      }
    },
    // localStorage writes at once
    async save() {},
    async clear() {
      Object.keys(localStorage)
        .filter((key) => key.startsWith(prefix))
        .forEach((key) => localStorage.removeItem(key));
    },
  };
}

/** Saved settings: a file in the app, localStorage on a website */
export function createStore(name: string): KeyValueStore {
  const store = rawStore(name);
  if (!SENSITIVE.has(name)) return store;

  // No key (the lock is off, or still locked): read/write as before, so a
  // phone that never turns the lock on sees no change at all.
  // Not a `{ ...store }` spread: `save`/`clear` live on `LazyStore`'s
  // prototype in Tauri, so a spread would silently drop them
  return {
    save: () => store.save(),
    clear: () => store.clear(),
    async get<T>(key: string) {
      const stored = await store.get<unknown>(key);
      if (stored === undefined) return undefined;
      const master = getMasterKey();
      if (!master || typeof stored !== "string") return stored as T;
      try {
        return await decryptValue<T>(master, stored);
      } catch {
        // wrong key or pre-lock plaintext that merely looks like a string:
        // never hand back something that isn't really the saved value
        return undefined;
      }
    },
    async set(key, value) {
      const master = getMasterKey();
      await store.set(key, master ? await encryptValue(master, value) : value);
    },
  };
}

/** Opens http(s) in the browser and tel: / mailto: in their apps */
export async function openLink(url: string) {
  if (isTauri) return openUrl(url);
  if (/^https?:/i.test(url)) window.open(url, "_blank", "noopener,noreferrer");
  else window.location.href = url;
}

export async function getAppVersion(): Promise<string> {
  return isTauri ? getVersion() : __APP_VERSION__;
}

/** The browser asks for the camera by itself, only the phone app needs this */
export async function ensureCameraPermission(): Promise<string> {
  if (!isTauri) return "granted";
  const state = await checkPermissions();
  return state === "granted" ? state : requestPermissions();
}
