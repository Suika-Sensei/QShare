import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import { ProfileSwitcher } from "@/components/ProfileSwitcher";
import { deleteProfile, useProfiles } from "@/hooks/useProfiles";
import Markdown from "@/components/Markdown";
import { updateProfile, useProfile, type Profile } from "@/hooks/useProfile";
import { Button } from "@/components/ui";
import Field from "./Field";
import ProfileHeader from "./ProfileHeader";

const INPUT =
  "w-full min-w-0 border-0 bg-transparent p-0 pt-0.5 text-base text-[var(--md-sys-color-on-surface)] outline-none placeholder:text-[var(--md-sys-color-on-surface-variant)] placeholder:opacity-50";

export default function Account() {
  const { t } = useTranslation();
  const profile = useProfile();
  const [preview, setPreview] = useState(false);
  const [sure, setSure] = useState(false);
  const { list, activeId } = useProfiles();

  const bind = (key: keyof Profile) => ({
    value: profile[key],
    onChange: (event: { target: { value: string } }) =>
      updateProfile({ [key]: event.target.value }),
  });

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-8 pt-[calc(env(safe-area-inset-top,0px)+16px)]">
        <h1 className="m-0 text-[22px] font-normal text-[var(--md-sys-color-on-surface)]">
          {t("account.title")}
        </h1>
        {/* every profile has its own data */}
        <div className="-mx-4">
          <ProfileSwitcher />
        </div>

        <ProfileHeader />

        <div className="grid gap-3 sm:grid-cols-2">
          <Field
            icon="badge"
            label={t("account.name")}
            className="sm:col-span-2"
          >
            <input
              type="text"
              autoComplete="name"
              maxLength={60}
              placeholder={t("account.namePh")}
              className={INPUT}
              {...bind("name")}
            />
          </Field>
          <Field icon="cake" label={t("account.age")}>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={120}
              placeholder={t("account.agePh")}
              className={INPUT}
              {...bind("age")}
            />
          </Field>
          <Field icon="location_on" label={t("account.city")}>
            <input
              type="text"
              maxLength={60}
              placeholder={t("account.cityPh")}
              className={INPUT}
              {...bind("city")}
            />
          </Field>
          <Field icon="work" label={t("account.role")}>
            <input
              type="text"
              maxLength={60}
              placeholder={t("account.rolePh")}
              className={INPUT}
              {...bind("role")}
            />
          </Field>
          <Field icon="apartment" label={t("account.company")}>
            <input
              type="text"
              maxLength={60}
              placeholder={t("account.companyPh")}
              className={INPUT}
              {...bind("company")}
            />
          </Field>
          <Field
            icon="notes"
            label={t("account.about")}
            className="sm:col-span-2"
          >
            {preview ? (
              <div className="min-h-[4.5rem] pt-1 text-base text-[var(--md-sys-color-on-surface)]">
                {profile.about.trim() ? (
                  <Markdown>{profile.about}</Markdown>
                ) : (
                  <span className="opacity-50">{t("account.aboutPh")}</span>
                )}
              </div>
            ) : (
              <textarea
                rows={3}
                maxLength={400}
                placeholder={t("account.aboutPh")}
                className={`${INPUT} resize-none`}
                {...bind("about")}
              />
            )}
            <span className="mt-1 flex items-center justify-between gap-2 text-xs text-[var(--md-sys-color-on-surface-variant)]">
              <span className="opacity-70">{t("account.markdownHint")}</span>
              <span className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    setPreview((on) => !on);
                  }}
                  className="flex cursor-pointer items-center gap-1 rounded-full border-none bg-[var(--md-sys-color-primary-container)] px-2.5 py-1 text-xs font-medium text-[var(--md-sys-color-on-primary-container)] transition-transform duration-150 active:scale-95"
                >
                  <Icon name={preview ? "edit" : "visibility"} size={14} />
                  {preview ? t("account.editText") : t("account.preview")}
                </button>
                <span className="opacity-70">{profile.about.length}/400</span>
              </span>
            </span>
          </Field>
        </div>

        {/* removes this whole profile: its networks and data */}
        <Button
          tone={sure ? "danger" : "dangerSoft"}
          icon="delete"
          className="w-full"
          disabled={list.length < 2}
          onClick={() => {
            if (!sure) return setSure(true);
            deleteProfile(activeId);
            setSure(false);
          }}
          onBlur={() => setSure(false)}
        >
          {sure ? t("profiles.sure") : t("profiles.delete")}
        </Button>
        {list.length < 2 && (
          <p className="m-0 -mt-2 text-center text-xs text-[var(--md-sys-color-on-surface-variant)]">
            {t("profiles.lastOne")}
          </p>
        )}
      </div>
    </div>
  );
}
