import { useEffect, type RefObject } from "react";

/**
 * Cuts a rounded hole in the app where `target` stands, so the camera behind
 * the page is seen there and nowhere else. The element moves with the screens
 * it is on, so its place is followed every frame
 */
export function useCameraHole(
  target: RefObject<HTMLElement | null>,
  active: boolean,
) {
  useEffect(() => {
    const root = document.getElementById("root");
    if (!active || !root) return;

    let frame = 0;
    let last = "";
    const follow = () => {
      const element = target.current;
      if (element) {
        const box = element.getBoundingClientRect();
        const base = root.getBoundingClientRect();
        // inside the border, which stays painted
        const edge = element.clientLeft;
        const x = box.left - base.left + edge;
        const y = box.top - base.top + edge;
        const w = box.width - edge * 2;
        const h = box.height - edge * 2;
        const r = Math.max(
          0,
          parseFloat(getComputedStyle(element).borderTopLeftRadius) - edge,
        );
        const path =
          `M0 0H${base.width}V${base.height}H0Z` +
          `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}` +
          `v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}` +
          `a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
        if (path !== last) {
          last = path;
          root.style.clipPath = `path(evenodd, "${path}")`;
        }
      }
      frame = requestAnimationFrame(follow);
    };
    follow();

    return () => {
      cancelAnimationFrame(frame);
      root.style.clipPath = "";
    };
  }, [target, active]);
}
