/** A small number next to a title */
export default function CountBadge({ count }: { count: number }) {
  return (
    // the key replays the bounce when the number changes
    <span
      key={count}
      className="flex h-6 min-w-6 animate-[badge-pop_300ms_cubic-bezier(0.2,0,0,2)] items-center justify-center rounded-full bg-[var(--md-sys-color-primary-container)] px-1.5 text-xs font-medium text-[var(--md-sys-color-on-primary-container)]"
    >
      {count}
    </span>
  );
}
