/**
 * The master key, kept in memory only (never saved as-is). `null` means
 * either the app lock is off, or it is on and still locked - either way,
 * `createStore` falls back to plain storage so nothing silently vanishes.
 * A separate module from `useAppLock` so `platform/index.ts` can read it
 * without importing a hook (that would be a circular import).
 */
let key: CryptoKey | null = null;
const listeners = new Set<() => void>();

export const getMasterKey = () => key;

export function setMasterKey(next: CryptoKey | null) {
  // re-encrypting sets the key it already holds; telling everyone would
  // flash the lock screen over whatever is on it
  if (key === next) return;
  key = next;
  listeners.forEach((listener) => listener());
}

export function subscribeMasterKey(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
