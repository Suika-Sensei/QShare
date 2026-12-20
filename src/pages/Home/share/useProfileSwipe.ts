import { useEffect, useRef, type RefObject } from "react";
import { getActive, setActiveProfile, useProfiles } from "@/hooks/useProfiles";

/**
 * Swipe the card up or down to go through the profiles (the dots show where).
 * `shown` changes whenever the element may have been mounted anew
 */
export function useProfileSwipe(
  target: RefObject<HTMLElement | null>,
  enabled: boolean,
  shown: unknown,
) {
  const profiles = useProfiles();
  const activeProfile = getActive(profiles);
  const latest = useRef({ list: profiles.list, id: activeProfile.id });
  latest.current = { list: profiles.list, id: activeProfile.id };
  useEffect(() => {
    const card = target.current;
    if (!card || !enabled) return;
    let start: { x: number; y: number } | null = null;
    // the neighbour in a direction, or null at the ends
    const neighbour = (dy: number) => {
      const { list, id } = latest.current;
      const i = list.findIndex((p) => p.id === id);
      return list[i + (dy > 0 ? 1 : -1)] ?? null;
    };
    const down = (e: TouchEvent) => {
      start = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const move = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.touches[0].clientX - start.x;
      const dy = e.touches[0].clientY - start.y;
      // a vertical move that will switch the profile must not scroll the page
      if (Math.abs(dy) > 8 && Math.abs(dy) > Math.abs(dx) && neighbour(dy)) {
        if (e.cancelable) e.preventDefault();
      }
    };
    const up = (e: TouchEvent) => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.abs(dy) < 50 || Math.abs(dy) < Math.abs(dx) * 1.5) return;
      const next = neighbour(dy);
      if (!next) return;
      // the tap that follows a swipe must not open the full screen card
      card.dataset.swiped = "1";
      setTimeout(() => delete card.dataset.swiped, 300);
      setActiveProfile(next.id);
    };
    card.addEventListener("touchstart", down, { passive: true });
    card.addEventListener("touchmove", move, { passive: false });
    card.addEventListener("touchend", up, { passive: true });
    return () => {
      card.removeEventListener("touchstart", down);
      card.removeEventListener("touchmove", move);
      card.removeEventListener("touchend", up);
    };
  }, [target, enabled, shown]);
}
