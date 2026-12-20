import { useTranslation } from "react-i18next";
import { reveal } from "@/hooks/reveal";
import { useAppVersion } from "@/hooks/useAppVersion";
import { APP_BUILD, APP_NAME } from "@/config";

/** Name, version and what the app is for */
export default function AboutCard() {
  const { t } = useTranslation();
  const version = useAppVersion();
  return (
    <div
      ref={reveal}
      data-reveal
      className="flex flex-col items-center gap-2 rounded-3xl bg-[var(--md-sys-color-surface-container)] p-6 text-center lg:col-span-2"
    >
      <img src="/icon.svg" alt="" className="h-20 w-20 object-contain" />
      <h2 className="m-0 text-2xl font-normal text-[var(--md-sys-color-on-surface)]">
        {APP_NAME}
      </h2>
      <p className="m-0 text-sm text-[var(--md-sys-color-on-surface-variant)]">
        {t("settings.version", { version })} · {t("settings.build", { build: APP_BUILD })}
      </p>
      <p className="m-0 text-sm leading-6 text-[var(--md-sys-color-on-surface-variant)]">
        {t("settings.tagline")}
      </p>
    </div>
  );
}
