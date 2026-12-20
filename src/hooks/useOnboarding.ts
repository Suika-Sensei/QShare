import { useSyncExternalStore } from "react";
import { createStore } from "@/platform";

const store = createStore("settings.json");
const KEY = "onboardingSeen";

let seen = true;
let loaded = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((listener) => listener());

store.get<boolean>(KEY).then((saved) => {
  seen = !!saved;
  loaded = true;
  emit();
});

/** `true` until the welcome screens finished (or were skipped), and while
 * that hasn't loaded yet - so they never flash on top of the real app */
export function useOnboardingPending(): boolean {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => !loaded || !seen,
  );
}

export function completeOnboarding() {
  seen = true;
  emit();
  store.set(KEY, true);
  store.save();
}

/** Settings has a "show it again" entry */
export function replayOnboarding() {
  seen = false;
  emit();
}
