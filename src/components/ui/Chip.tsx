import type { CSSProperties } from "react";
import { Icon } from "material-react";

interface Props {
  icon: string;
  text: string;
  /** Extra classes, for example an entrance animation */
  className?: string;
  style?: CSSProperties;
}

/** A fact about a person: age, city */
export default function Chip({ icon, text, className = "", style }: Props) {
  return (
    <span
      className={`flex items-center gap-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-3.5 py-1 text-sm font-medium text-[var(--md-sys-color-on-primary-container)] ${className}`}
      style={style}
    >
      <Icon name={icon} size={14} />
      {text}
    </span>
  );
}
