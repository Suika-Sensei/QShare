import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import {
  ACCENTS,
  setAppearance,
  useAppearance,
  type StyleId,
} from "@/hooks/useAppearance";

const STYLES: { id: StyleId; icon: string }[] = [
  { id: "material", icon: "palette" },
  { id: "glass", icon: "blur_on" },
];

/** Colour of the app and the look of its surfaces */
export default function AppearanceCard() {
  const { t } = useTranslation();
  const { accent, style } = useAppearance();

  return (
    <div className="flex flex-col gap-4 rounded-3xl bg-[var(--md-sys-color-surface-container)] p-4">
      <div className="flex items-center gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
          <Icon name="format_paint" />
        </span>
        <span className="flex flex-col">
          <span className="text-base text-[var(--md-sys-color-on-surface)]">
            {t("settings.appearance")}
          </span>
          <span className="text-sm text-[var(--md-sys-color-on-surface-variant)]">
            {t("settings.appearanceHint")}
          </span>
        </span>
      </div>

      {/* Look of the surfaces: each button is a small picture of it */}
      <div className="grid grid-cols-2 gap-3">
        {STYLES.map(({ id, icon }) => {
          const active = style === id;
          return (
            <button
              key={id}
              type="button"
              aria-pressed={active}
              onClick={() => setAppearance({ style: id })}
              className={`group relative flex cursor-pointer flex-col items-center gap-2 overflow-hidden rounded-2xl border-2 border-solid p-3 pb-2.5 text-sm font-medium transition-[border-color,transform] duration-200 active:scale-95 ${
                active
                  ? "border-[var(--md-sys-color-primary)] text-[var(--md-sys-color-on-surface)]"
                  : "border-transparent text-[var(--md-sys-color-on-surface-variant)]"
              } bg-[var(--md-sys-color-surface-container-high)]`}
            >
              {/* a miniature card */}
              <span
                aria-hidden="true"
                className="relative flex h-16 w-full items-center justify-center overflow-hidden rounded-xl"
                style={{
                  background:
                    "linear-gradient(135deg, var(--md-sys-color-primary), color-mix(in srgb, var(--md-sys-color-primary) 30%, #ff8bd1))",
                }}
              >
                <span
                  className={`h-9 w-3/4 rounded-xl ${
                    id === "glass"
                      ? "border border-solid border-white/60 bg-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] backdrop-blur-md"
                      : "bg-[var(--md-sys-color-primary-container)]"
                  }`}
                />
              </span>
              <span className="flex items-center gap-1.5">
                <Icon name={icon} size={16} />
                {t(`settings.style.${id}`)}
              </span>
              {active && (
                <span className="absolute right-2 top-2 flex h-5 w-5 animate-[badge-pop_250ms_cubic-bezier(0.2,0,0,1.8)] items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)">
                  <Icon name="check" size={14} />
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Accent colour */}
      <div className="flex items-center justify-between gap-1">
        {ACCENTS.map(({ id, color }) => {
          const active = accent === id;
          return (
            <button
              key={id}
              type="button"
              aria-label={t(`settings.accent.${id}`)}
              aria-pressed={active}
              title={t(`settings.accent.${id}`)}
              onClick={() => setAppearance({ accent: id })}
              className={`flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-[3px] border-solid p-0 transition-[transform,border-color] duration-200 ease-[cubic-bezier(0.2,0,0,1.6)] active:scale-[0.8] ${
                active
                  ? "scale-110 border-[var(--md-sys-color-on-surface)]"
                  : "border-transparent"
              }`}
              style={{ backgroundColor: color }}
            >
              {active && (
                <Icon
                  name="check"
                  size={20}
                  className="animate-[badge-pop_250ms_cubic-bezier(0.2,0,0,1.8)] text-white"
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
