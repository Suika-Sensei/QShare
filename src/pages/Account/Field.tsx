import type { ReactNode } from "react";
import { reveal } from "@/hooks/reveal";
import { IconTile } from "@/components/ui";

interface FieldProps {
  icon: string;
  label: string;
  className?: string;
  children: ReactNode;
}

/** A field with an icon tile, a small label and a ring while it is in use */
export default function Field({
  icon,
  label,
  className = "",
  children,
}: FieldProps) {
  return (
    <label
      ref={reveal}
      data-reveal
      className={`group flex cursor-text items-start gap-3 rounded-3xl border-2 border-solid border-transparent bg-[var(--md-sys-color-surface-container)] p-3 transition-[border-color,background-color] duration-200 focus-within:border-[var(--md-sys-color-primary)] focus-within:bg-[var(--md-sys-color-surface-container-high)] ${className}`}
    >
      <IconTile
        icon={icon}
        className="transition-transform duration-300 group-focus-within:scale-110 group-focus-within:-rotate-6"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-xs font-medium tracking-wide text-[var(--md-sys-color-on-surface-variant)] transition-colors group-focus-within:text-[var(--md-sys-color-primary)]">
          {label}
        </span>
        {children}
      </span>
    </label>
  );
}
