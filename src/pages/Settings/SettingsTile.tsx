import type { ReactNode } from "react";
import { reveal } from "@/hooks/reveal";
import { IconTile } from "@/components/ui";

interface TileProps {
  icon: string;
  title: string;
  hint: string;
  onClick?: () => void;
  /** Extra control on the right side */
  children?: ReactNode;
  danger?: boolean;
}

/** One row of the settings list; a button if it has an action of its own */
export default function SettingsTile({
  icon,
  title,
  hint,
  onClick,
  children,
  danger,
}: TileProps) {
  const Tag = onClick ? "button" : "div";

  return (
    <Tag
      ref={reveal}
      data-reveal
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`flex w-full items-center gap-4 rounded-3xl border-none bg-[var(--md-sys-color-surface-container)] p-4 text-left ${
        onClick
          ? "cursor-pointer transition-transform duration-150 active:scale-[0.98]"
          : ""
      }`}
    >
      <IconTile icon={icon} danger={danger} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-base text-[var(--md-sys-color-on-surface)]">
          {title}
        </span>
        <span className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
          {hint}
        </span>
      </span>
      {children}
    </Tag>
  );
}
