import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon, useBack } from "material-react";
import {
  setActiveProfile,
  useProfiles,
  type ProfileEntry,
} from "@/hooks/useProfiles";

/** The active profile as a pill; a tap opens the list of all profiles */
export default function ProfileMenu() {
  const { t } = useTranslation();
  const { list, activeId } = useProfiles();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useBack(open, () => setOpen(false));

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  // a swipe on the card can switch the profile under an open list
  useEffect(() => setOpen(false), [activeId]);

  if (list.length < 2) return null;

  const label = (p: ProfileEntry) =>
    p.name.trim() ||
    (p.kind === "payment" ? t("profiles.payment") : t("profiles.personal"));
  const active = list.find((p) => p.id === activeId) ?? list[0];

  return (
    <div ref={box} className="relative flex justify-center">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="flex h-8 max-w-[70%] cursor-pointer items-center gap-1 rounded-full border-none bg-[var(--md-sys-color-primary)] pl-3 pr-2 text-xs font-medium text-(--md-sys-color-on-primary) shadow-md transition-transform duration-200 active:scale-95"
      >
        <Icon name={active.icon} size={14} />
        <span className="truncate">{label(active)}</span>
        <Icon
          name="expand_more"
          size={14}
          className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <ul
          role="listbox"
          data-glass="sheet"
          className="absolute top-full z-30 mt-1.5 flex max-h-64 w-56 max-w-[80vw] origin-top animate-[card-rise_220ms_cubic-bezier(0.2,0,0,1.2)_backwards] flex-col gap-0.5 overflow-y-auto rounded-3xl bg-[var(--md-sys-color-surface-container-high)] p-1.5 shadow-2xl"
        >
          {list.map((p) => {
            const on = p.id === activeId;
            return (
              <li key={p.id} role="option" aria-selected={on}>
                <button
                  type="button"
                  onClick={() => {
                    setActiveProfile(p.id);
                    setOpen(false);
                  }}
                  className={`flex h-11 w-full cursor-pointer items-center gap-3 rounded-2xl border-none px-3 text-left text-sm transition-colors duration-150 ${
                    on
                      ? "bg-[var(--md-sys-color-primary-container)] font-medium text-(--md-sys-color-on-primary-container)"
                      : "bg-transparent text-[var(--md-sys-color-on-surface)] hover:bg-[color-mix(in_srgb,var(--md-sys-color-on-surface)_8%,transparent)]"
                  }`}
                >
                  <Icon name={p.icon} size={20} filled={on} />
                  <span className="min-w-0 flex-1 truncate">{label(p)}</span>
                  {on && <Icon name="check" size={18} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
