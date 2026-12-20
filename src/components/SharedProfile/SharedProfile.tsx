import { useTranslation } from "react-i18next";
import type { ShareProfile } from "@/protocol/qshareProtocol";
import { Avatar, Chip, ProfileBanner } from "@/components/ui";

// Control and direction characters hide the real text
const HIDDEN = /[\u0000-\u0008\u000B-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩﻿]/g;
const clean = (text?: string) => (text ?? "").replace(HIDDEN, "").trim();

/** Who shared the code. Came from a scanned QR, so it is shown as plain text only */
export default function SharedProfile({ profile }: { profile?: ShareProfile }) {
  const { t } = useTranslation();
  if (!profile) return null;

  const name = clean(profile.name);
  const work = [clean(profile.role), clean(profile.company)]
    .filter(Boolean)
    .join(" · ");
  const age = clean(profile.age);
  const city = clean(profile.city);
  const about = clean(profile.about);
  const { photo = "", banner } = profile;
  if (!name && !work && !age && !city && !about && !photo && !banner)
    return null;

  const chips = [
    age && {
      icon: "cake",
      text: t("account.yearsOld", { count: Number(age) }),
    },
    city && { icon: "location_on", text: city },
  ].filter(Boolean) as { icon: string; text: string }[];

  // the same face as the profile card of the sharing screen
  return (
    <div className="shrink-0 overflow-hidden rounded-3xl bg-[var(--md-sys-color-surface-container)] text-center text-[var(--md-sys-color-on-surface)]">
      <ProfileBanner image={banner} className="h-24" />

      <div className="-mt-10 flex flex-col items-center gap-2 px-5 pb-4">
        <Avatar
          photo={photo}
          name={name}
          size={80}
          className="relative ring-4 ring-[var(--md-sys-color-surface-container)]"
        />
        <span className="break-words text-xl font-medium leading-tight">
          {name || t("account.noName")}
        </span>
        {work && (
          <span className="break-words text-sm leading-tight text-[var(--md-sys-color-primary)]">
            {work}
          </span>
        )}
        {chips.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2">
            {chips.map((chip) => (
              <Chip key={chip.icon} icon={chip.icon} text={chip.text} />
            ))}
          </div>
        )}
        {about && (
          <p className="m-0 max-h-28 w-full overflow-y-auto whitespace-pre-wrap break-words text-sm text-[var(--md-sys-color-on-surface-variant)]">
            {about}
          </p>
        )}
      </div>
    </div>
  );
}
