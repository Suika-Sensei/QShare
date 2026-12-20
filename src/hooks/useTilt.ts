import type { PointerEvent } from "react";

/**
 * A card that leans towards the pointer, like a real one held in the hand. It
 * sets --rx/--ry (degrees) and --mx/--my (where the pointer is) on the element
 */
export function useTilt(maxX: number, maxY: number) {
  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (event.pointerType === "touch") return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width - 0.5;
    const y = (event.clientY - box.top) / box.height - 0.5;
    const style = event.currentTarget.style;
    style.setProperty("--rx", `${(-y * maxX).toFixed(2)}deg`);
    style.setProperty("--ry", `${(x * maxY).toFixed(2)}deg`);
    style.setProperty("--mx", `${((x + 0.5) * 100).toFixed(0)}%`);
    style.setProperty("--my", `${((y + 0.5) * 100).toFixed(0)}%`);
  };
  const onPointerLeave = (event: PointerEvent<HTMLElement>) => {
    event.currentTarget.style.setProperty("--rx", "0deg");
    event.currentTarget.style.setProperty("--ry", "0deg");
  };
  return { onPointerMove, onPointerLeave };
}
