import { useTranslation } from "react-i18next";
import { LANGUAGES, setLanguage } from "@/i18n";

/** The three languages side by side */
export default function LanguageSwitch({
  className = "",
}: {
  className?: string;
}) {
  const { i18n } = useTranslation();
  return (
    <div
      className={`grid grid-cols-3 gap-1 rounded-full bg-[var(--md-sys-color-surface-container-highest)] p-1 ${className}`}
    >
      {LANGUAGES.map(([code, label]) => {
        const active = i18n.language === code;
        return (
          <button
            key={code}
            type="button"
            lang={code}
            aria-pressed={active}
            onClick={() => setLanguage(code)}
            className={`cursor-pointer truncate rounded-full border-none px-3 py-2 text-sm font-medium transition-colors duration-200 ${
              active
                ? "bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)"
                : "bg-transparent text-[var(--md-sys-color-on-surface-variant)]"
            }`}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}
