import type { ReactNode } from "react";
import { Icon } from "material-react";

/**
 * The one empty-list card of the app: a soft square with a floating icon
 * in a circle, a line saying there is nothing, and a hint on how to
 * change that. Every screen with nothing to show uses this
 */
export default function EmptyState({
  icon,
  title,
  hint,
  compact = false,
  children,
  className = "",
}: {
  /** Material Symbol standing for whatever is missing */
  icon: string;
  title: string;
  /** One line on how to fill this screen */
  hint?: ReactNode;
  /** Only as tall as its contents: for sheets and narrow panels */
  compact?: boolean;
  /** A button under the hint, where one makes sense */
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex justify-center ${className}`}>
      <div
        className={`flex w-full max-w-[19rem] animate-[pop-in_400ms_cubic-bezier(0.2,0,0,1.3)_backwards] flex-col items-center justify-center gap-3 rounded-[2rem] bg-[var(--md-sys-color-surface-container)] text-center ${
          compact ? "px-8 py-10" : "aspect-square p-8"
        }`}
      >
        <span className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
          <Icon
            name={icon}
            size={40}
            className="animate-[float_3s_ease-in-out_infinite]"
          />
        </span>
        <p className="m-0 text-lg text-[var(--md-sys-color-on-surface)]">
          {title}
        </p>
        {hint && (
          <p className="m-0 text-sm text-[var(--md-sys-color-on-surface-variant)]">
            {hint}
          </p>
        )}
        {children}
      </div>
    </div>
  );
}
