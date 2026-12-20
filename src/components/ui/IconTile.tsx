import { Icon } from "material-react";

/** The rounded square with an icon that starts a row */
export default function IconTile({
  icon,
  danger,
  className = "",
}: {
  icon: string;
  danger?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
        danger
          ? "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]"
          : "bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
      } ${className}`}
    >
      <Icon name={icon} />
    </span>
  );
}
