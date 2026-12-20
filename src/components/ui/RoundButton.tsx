import type { ButtonHTMLAttributes, Ref } from "react";
import { Icon } from "material-react";

const TONES = {
  plain: "bg-transparent text-[var(--md-sys-color-on-surface-variant)]",
  accent: "bg-transparent text-[var(--md-sys-color-primary)]",
  danger: "bg-transparent text-[var(--md-sys-color-error)]",
  primary: "bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)",
  surface:
    "bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface-variant)]",
  dangerSoft:
    "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]",
  /** On top of a picture */
  overlay: "bg-black/40 text-white backdrop-blur-sm",
};

const SIZES = { sm: "h-8 w-8", md: "h-10 w-10", lg: "h-11 w-11" };

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  icon: string;
  filled?: boolean;
  /** Read aloud and shown on hover: an icon alone says too little */
  label: string;
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
}

/** A round button with one icon */
export default function RoundButton({
  icon,
  filled,
  label,
  tone = "plain",
  size = "md",
  className = "",
  ...rest
}: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`flex shrink-0 cursor-pointer items-center justify-center rounded-full border-none p-0 transition-transform duration-150 active:scale-90 ${SIZES[size]} ${TONES[tone]} ${className}`}
      {...rest}
    >
      <Icon name={icon} filled={filled} size={size === "sm" ? 18 : 22} />
    </button>
  );
}
