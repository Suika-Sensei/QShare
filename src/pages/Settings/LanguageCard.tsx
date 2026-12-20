import { useTranslation } from "react-i18next";
import { reveal } from "@/hooks/reveal";
import { IconTile, LanguageSwitch } from "@/components/ui";

export default function LanguageCard() {
  const { t } = useTranslation();
  return (
    <div
      ref={reveal}
      data-reveal
      className="flex flex-col gap-3 rounded-3xl bg-[var(--md-sys-color-surface-container)] p-4"
    >
      <div className="flex items-center gap-4">
        <IconTile icon="language" />
        <span className="text-base text-[var(--md-sys-color-on-surface)]">
          {t("settings.language")}
        </span>
      </div>
      <LanguageSwitch />
    </div>
  );
}
