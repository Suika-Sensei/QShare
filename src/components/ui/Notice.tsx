import type { ReactNode } from "react";

/** A warning above the contacts, for example about a newer code */
export default function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="m-0 rounded-xl bg-[var(--md-sys-color-tertiary-container)] p-3 text-sm text-[var(--md-sys-color-on-tertiary-container)]">
      {children}
    </p>
  );
}
