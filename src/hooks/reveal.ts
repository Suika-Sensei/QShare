/**
 * Entrance animation for anything that scrolls into view: put `data-reveal` and
 * `ref={reveal}` on an element. Those that appear together come one by one.
 * The animation itself is in styles/layout.css
 */
const STEP_MS = 55;
const MAX_STEPS = 12;

const observer = new IntersectionObserver((entries) => {
  let order = 0;
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const element = entry.target as HTMLElement;
    element.style.animationDelay = `${Math.min(order++, MAX_STEPS) * STEP_MS}ms`;
    // a data attribute survives React re-renders, a class would be overwritten
    element.dataset.revealed = "";
    observer.unobserve(element);
  }
});

export function reveal(element: HTMLElement | null) {
  if (!element) return;
  observer.observe(element);
  return () => observer.unobserve(element);
}
