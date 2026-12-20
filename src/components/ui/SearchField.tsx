import { useTranslation } from "react-i18next";
import { Icon } from "material-react";

interface Props {
  value: string;
  onChange: (value: string) => void;
  className?: string;
  /** What is searched; the networks by default */
  label?: string;
}

/** The search pill */
export default function SearchField({
  value,
  onChange,
  className = "",
  label,
}: Props) {
  const { t } = useTranslation();
  return (
    <label
      className={`flex shrink-0 items-center gap-3 rounded-full bg-[var(--md-sys-color-surface-container-high)] px-4 py-2.5 text-[var(--md-sys-color-on-surface-variant)] ${className}`}
    >
      <Icon name="search" className="shrink-0" />
      <input
        type="text"
        aria-label={label || t("networks.search")}
        placeholder={label || t("networks.search")}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-w-0 flex-1 border-0 bg-transparent text-sm text-[var(--md-sys-color-on-surface)] outline-none placeholder:text-[var(--md-sys-color-on-surface-variant)]"
      />
      {value && (
        <button
          type="button"
          aria-label={t("common.close")}
          onClick={() => onChange("")}
          className="flex shrink-0 cursor-pointer border-none bg-transparent p-0 text-inherit"
        >
          <Icon name="close" size={20} />
        </button>
      )}
    </label>
  );
}
