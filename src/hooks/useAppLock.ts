import { useSyncExternalStore } from "react";
import { createStore } from "@/platform";
import {
  deriveKey,
  exportKeyB64,
  importKeyB64,
  randomKey,
  randomSaltB64,
  unwrapKey,
  wrapKey,
} from "@/platform/crypto";
import { getMasterKey, setMasterKey, subscribeMasterKey } from "@/platform/secureKey";
import { biometricAvailable, biometricDecrypt, biometricEncrypt } from "@/platform/biometric";

/**
 * The app's own PIN lock. Setting a PIN also starts encrypting the stores
 * that hold somebody else's data (a stolen phone or a copied app-data folder
 * should show ciphertext, not JSON) - the PIN wraps the one real key, so
 * changing or removing the PIN never has to touch the data itself, only the
 * small wrapper kept here
 */
interface Security {
  saltB64: string;
  wrappedKeyB64: string;
  /** The same master key, wrapped by the OS biometric vault instead of the
   * PIN - absent unless the user turned biometric unlock on separately */
  biometricWrapB64?: string;
}

const store = createStore("security.json");
const KEY = "lock";

let security: Security | undefined;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Resolves once it's safe to read a sensitive store: right away if there's
 * no PIN, otherwise only after the first successful unlock. Sensitive-data
 * hooks fetch their file at module load time, which runs before the app
 * ever renders `LockScreen` - without this gate they'd read ciphertext
 * straight into their in-memory state and never recover from it */
export const lockReady: Promise<void> = store.get<Security>(KEY).then((saved) => {
  security = saved;
  loaded = true;
  emit();
  if (!security || getMasterKey()) return;
  return new Promise<void>((resolve) => {
    const unsubscribe = subscribeMasterKey(() => {
      if (!getMasterKey()) return;
      unsubscribe();
      resolve();
    });
  });
});

/** Is a PIN set at all (regardless of whether it's been entered yet) */
export function useLockEnabled(): boolean {
  return useSyncExternalStore(subscribe, () => !!security);
}

/** Is biometric unlock turned on (only meaningful once the PIN lock is) */
export function useBiometricEnabled(): boolean {
  return useSyncExternalStore(subscribe, () => !!security?.biometricWrapB64);
}

/** True until the right PIN is entered. Also true before the saved state has
 * loaded, so a locked app never flashes real content first */
export function useLocked(): boolean {
  return useSyncExternalStore(
    (listener) => {
      const a = subscribe(listener);
      const b = subscribeMasterKey(listener);
      return () => {
        a();
        b();
      };
    },
    () => !loaded || (!!security && !getMasterKey()),
  );
}

/** Stores that keep somebody else's data, read under `oldKey` and
 * re-saved under `newKey`. `null` either side means plain JSON */
const SENSITIVE_ENTRIES: [file: string, entry: string][] = [
  ["profiles.json", "state"],
  ["account.json", "profile"],
  ["social-networks.json", "networks"],
  ["scan-history.json", "entries"],
  ["contacts.json", "people"],
];

/** Everything is read under the old key first, and only then does the key
 * change - swapping it back and forth per file would look, for a moment,
 * exactly like a locked app and throw the lock screen up over the page */
async function reencrypt(oldKey: CryptoKey | null, newKey: CryptoKey | null) {
  setMasterKey(oldKey);
  const read: [store: ReturnType<typeof createStore>, entry: string, value: unknown][] =
    [];
  for (const [file, entry] of SENSITIVE_ENTRIES) {
    const entryStore = createStore(file);
    read.push([entryStore, entry, await entryStore.get(entry)]);
  }
  setMasterKey(newKey);
  for (const [entryStore, entry, value] of read) {
    if (value === undefined) continue;
    await entryStore.set(entry, value);
    await entryStore.save();
  }
}

/** First time: turns the lock on. Already on: changes the PIN */
export async function setPin(pin: string) {
  const saltB64 = randomSaltB64();
  const kek = await deriveKey(pin, saltB64);
  const existingKey = getMasterKey();
  const masterKey = existingKey ?? (await randomKey());
  const wrappedKeyB64 = await wrapKey(kek, masterKey);
  security = { saltB64, wrappedKeyB64, biometricWrapB64: security?.biometricWrapB64 };
  await store.set(KEY, security);
  await store.save();
  if (existingKey) setMasterKey(masterKey);
  else await reencrypt(null, masterKey);
  emit();
}

/** `false`: wrong PIN, nothing changed */
export async function unlock(pin: string): Promise<boolean> {
  if (!security) return true;
  try {
    const kek = await deriveKey(pin, security.saltB64);
    const masterKey = await unwrapKey(kek, security.wrappedKeyB64);
    setMasterKey(masterKey);
    emit();
    return true;
  } catch {
    return false;
  }
}

/** Turns the lock off again: the data is decrypted back to plain JSON first,
 * so it stays readable afterwards */
export async function disableLock() {
  const key = getMasterKey();
  // the lock is off from this moment on, so dropping the key below cannot
  // be mistaken for "locked and waiting for a PIN"
  security = undefined;
  await reencrypt(key, null);
  await store.clear();
  emit();
}

/** Re-locks the app (new process start, or the background timeout) */
export function lockNow() {
  setMasterKey(null);
}

export const canUseBiometric = biometricAvailable;

/** Requires an unlocked session - wraps the already-unwrapped master key a
 * second time, behind the OS fingerprint/face prompt instead of the PIN */
export async function enableBiometric(reason: string): Promise<boolean> {
  const masterKey = getMasterKey();
  if (!security || !masterKey) return false;
  const biometricWrapB64 = await biometricEncrypt(reason, await exportKeyB64(masterKey));
  if (!biometricWrapB64) return false;
  security = { ...security, biometricWrapB64 };
  await store.set(KEY, security);
  await store.save();
  emit();
  return true;
}

export async function disableBiometric() {
  if (!security?.biometricWrapB64) return;
  security = { ...security, biometricWrapB64: undefined };
  await store.set(KEY, security);
  await store.save();
  emit();
}

/** `false`: no fingerprint set up, cancelled, or not recognised */
export async function unlockWithBiometric(reason: string): Promise<boolean> {
  if (!security?.biometricWrapB64) return false;
  const keyB64 = await biometricDecrypt(reason, security.biometricWrapB64);
  if (!keyB64) return false;
  setMasterKey(await importKeyB64(keyB64));
  emit();
  return true;
}
