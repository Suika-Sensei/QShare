import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import Markdown from "@/components/Markdown";
import { navigateTo } from "@/hooks/navigate";
import { isProfileEmpty, useProfile } from "@/hooks/useProfile";
import { Avatar, Chip, ProfileBanner } from "@/components/ui";

/** Left half of the wide card: who is sharing. The bottom is the left part
    of the tear-off stub, with the button to edit */
export default function ProfileSection({
  preview = false,
}: {
  /** In the full screen card: no edit stub, parts come in at once */
  preview?: boolean;
}) {
  const { t } = useTranslation();
  const profile = useProfile();
  const empty = isProfileEmpty(profile);
  const work = [profile.role, profile.company]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" · ");
  const chips = [
    profile.age.trim() && {
      icon: "cake",
      text: t("account.yearsOld", { count: Number(profile.age) }),
    },
    profile.city.trim() && { icon: "location_on", text: profile.city.trim() },
  ].filter(Boolean) as { icon: string; text: string }[];

  // the phone card is small: a description takes the place of the job and chips
  const brief = preview && profile.about.trim() !== "";

  // parts rise one after another once the card has landed
  let step = 0;
  const rise = (extra = "") => ({
    className: `animate-[card-rise_550ms_cubic-bezier(0.2,0,0,1.3)_backwards] ${extra}`,
    style: { animationDelay: `${(preview ? 250 : 1300) + step++ * 90}ms` },
  });

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col items-center text-center">
      {/* The banner, or the same waves as on the Account tab */}
      {!empty && (
        <ProfileBanner
          image={profile.banner}
          className={preview ? "h-24" : "h-28"}
          contentClassName="animate-[card-backdrop-zoom_1200ms_cubic-bezier(0.2,0,0,1)_1000ms_backwards]"
        />
      )}

      <div
        className={`flex min-h-0 w-full flex-1 flex-col items-center overflow-y-auto ${preview ? "gap-2 px-6 pb-4" : "gap-3 px-7 pb-4"} ${empty ? "justify-center" : preview ? "-mt-14 pt-1" : "-mt-[60px] pt-1"}`}
      >
        {empty ? (
          <>
            <span
              className={`flex animate-[float_5s_ease-in-out_2.5s_infinite] items-center justify-center rounded-full border-2 border-dashed border-[var(--md-sys-color-outline)] text-[var(--md-sys-color-on-surface-variant)] h-24 w-24`}
            >
              <Icon name="person_add" size={36} />
            </span>
            <span
              {...rise(
                "text-lg font-medium text-[var(--md-sys-color-on-surface)]",
              )}
            >
              {t("account.fill")}
            </span>
            <span
              {...rise(
                `text-sm text-[var(--md-sys-color-on-surface-variant)] `,
              )}
            >
              {t("account.fillHint")}
            </span>
          </>
        ) : (
          <>
            <div {...rise("relative z-10")}>
              <Avatar
                photo={profile.photo}
                name={profile.name}
                size={preview ? 96 : 112}
                className="animate-[avatar-glow_3s_ease-in-out_2.4s_infinite] ring-4 ring-[var(--md-sys-color-surface-container)]"
              />
            </div>
            <span
              {...rise(
                `break-words font-medium text-[var(--md-sys-color-on-surface)] ${preview ? "text-2xl leading-tight" : "text-2xl"}`,
              )}
            >
              {profile.name.trim() || t("account.noName")}
            </span>
            {!brief && work && (
              <span
                {...rise(
                  `text-[var(--md-sys-color-primary)] ${preview ? "text-base leading-tight" : "text-base"}`,
                )}
              >
                {work}
              </span>
            )}
            {!brief && chips.length > 0 && (
              <span className="flex flex-wrap justify-center gap-2">
                {chips.map((chip) => (
                  <Chip
                    key={chip.icon}
                    icon={chip.icon}
                    text={chip.text}
                    className="animate-[pop-in_400ms_cubic-bezier(0.2,0,0,1.6)_backwards]"
                    style={{
                      animationDelay: `${(preview ? 250 : 1300) + step++ * 90}ms`,
                    }}
                  />
                ))}
              </span>
            )}
            {profile.about.trim() && (
              <div
                {...rise(
                  `w-full overflow-y-auto text-[var(--md-sys-color-on-surface-variant)] ${preview ? "max-h-24 text-base leading-snug" : "max-h-40 text-base"}`,
                )}
              >
                <Markdown>{profile.about.trim()}</Markdown>
              </div>
            )}
          </>
        )}
      </div>

      {!preview && (
        <>
          {/* The same tear line and stub as on the right */}
          <div className="relative w-full shrink-0 border-0 border-t-2 border-dashed border-[color-mix(in_srgb,var(--md-sys-color-on-surface)_25%,transparent)]">
            <button
              type="button"
              onClick={() => navigateTo("account")}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-1.5 rounded-none border-none bg-transparent p-0 text-sm font-medium text-[var(--md-sys-color-primary)] transition-colors duration-200 hover:bg-[color-mix(in_srgb,var(--md-sys-color-primary)_10%,transparent)] active:scale-95"
            >
              <Icon name="edit" size={16} />
              {t("account.edit")}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
