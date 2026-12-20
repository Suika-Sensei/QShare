import type { ReactNode } from "react";

/** The buttons at the bottom of the result sheet, always in reach */
export default function SheetActions({ children }: { children: ReactNode }) {
  return (
    <div className="sheet-actions sticky -bottom-6 -mx-6 -mb-6 flex gap-3 bg-[var(--md-sys-color-surface-container-low)] px-6 pb-[calc(env(safe-area-inset-bottom,0px)+20px)] pt-3">
      {children}
    </div>
  );
}
