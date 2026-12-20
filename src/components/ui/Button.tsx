import type { ButtonHTMLAttributes, ReactNode } from "react";
import { Icon } from "material-react";

const TONES = {
  primary: "bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)",
  neutral:
    "bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface)]",
  danger: "bg-[var(--md-sys-color-error)] text-(--md-sys-color-on-error)",
  dangerSoft:
    "bg-[var(--md-sys-color-error-container)] text-[var(--md-sys-color-on-error-container)]",
  dangerText: "bg-transparent text-[var(--md-sys-color-error)]",
  text: "bg-transparent text-[var(--md-sys-color-primary)]",
  /** On top of a picture */
  overlay: "bg-black/40 text-white backdrop-blur-sm",
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: keyof typeof TONES;
  /** "md" for the main actions of a screen, "sm" inside small panels */
  size?: "sm" | "md";
  /** Name of a Material Symbol before the label */
  icon?: string;
  children: ReactNode;
}

/** The pill button of the app */
export default function Button({
  tone = "primary",
  size = "md",
  icon,
  className = "",
  children,
  ...rest
}: Props) {
  return (
    <button
      type="button"
      className={`flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full border-none text-sm font-medium transition-[transform,background-color,color] duration-150 active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 ${size === "md" ? "h-12 px-4" : "h-10 px-5"} ${TONES[tone]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={20} />}
      {children}
    </button>
  );
}
