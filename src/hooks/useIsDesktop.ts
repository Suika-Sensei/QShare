import { useSyncExternalStore } from "react";

/** The width from which the desktop layout is used (Tailwind's `lg`) */
const QUERY = "(min-width: 1024px)";

export function useIsDesktop() {
  return useSyncExternalStore(
    (notify) => {
      const media = matchMedia(QUERY);
      media.addEventListener("change", notify);
      return () => media.removeEventListener("change", notify);
    },
    () => matchMedia(QUERY).matches
  );
}
