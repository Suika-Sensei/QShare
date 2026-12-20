import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import {
  bannerFromFile,
  photoFromFile,
  updateProfile,
  useProfile,
} from "@/hooks/useProfile";
import { Avatar, Button, RoundButton } from "@/components/ui";

/** The top of the Account page: banner, photo and name */
export default function ProfileHeader() {
  const { t } = useTranslation();
  const profile = useProfile();
  const fileRef = useRef<HTMLInputElement>(null);
  const bannerRef = useRef<HTMLInputElement>(null);

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    try {
      updateProfile({ photo: await photoFromFile(file) });
    } catch {
      // not a picture: nothing to show
    }
  };

  const pickBanner = async (file?: File) => {
    if (!file) return;
    try {
      updateProfile({ banner: await bannerFromFile(file) });
    } catch {
      // not a picture: nothing to show
    }
  };

  return (
    <section
      className={`relative flex animate-[card-rise_450ms_cubic-bezier(0.2,0,0,1.2)_backwards] flex-col items-center gap-3 overflow-hidden rounded-[32px] bg-(--md-sys-color-primary-container) px-6 pb-6 pt-16 text-center shadow-lg sm:flex-row sm:text-left ${profile.banner ? "text-white" : "text-(--md-sys-color-on-primary-container)"}`}
    >
      {profile.banner ? (
        <>
          <img
            src={profile.banner}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full animate-[card-backdrop-zoom_900ms_cubic-bezier(0.2,0,0,1)_both] object-cover"
          />
          {/* keeps the text readable on any picture */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-black/10" />
        </>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 60"
          preserveAspectRatio="xMidYMid slice"
          className="pointer-events-none absolute inset-0 h-full w-full fill-(--md-sys-color-primary)"
        >
          <circle cx="6" cy="8" r="20" opacity="0.16" />
          <circle cx="98" cy="4" r="26" opacity="0.14" />
          <path d="M0 40C22 28 42 50 64 40s28-6 36-2v22H0z" opacity="0.3" />
          <path d="M0 52c20-10 44 8 66-2s24-4 34-2v12H0z" opacity="0.35" />
        </svg>
      )}

      {/* Banner buttons, in the corner */}
      <div className="absolute right-3 top-3 z-10 flex items-center gap-2">
        {profile.banner && (
          <RoundButton
            icon="delete"
            label={t("account.removeBanner")}
            tone="overlay"
            size="sm"
            onClick={() => updateProfile({ banner: "" })}
          />
        )}
        <Button
          tone="overlay"
          size="sm"
          icon="image"
          className="h-8! px-3.5"
          onClick={() => bannerRef.current?.click()}
        >
          {profile.banner ? t("account.banner") : t("account.addBanner")}
        </Button>
        <input
          ref={bannerRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            pickBanner(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>

      <div className="relative">
        <Avatar
          photo={profile.photo}
          name={profile.name}
          size={112}
          className="border-4 border-solid border-(--md-sys-color-surface) shadow-xl"
        />
        <RoundButton
          icon="photo_camera"
          label={profile.photo ? t("account.photo") : t("account.addPhoto")}
          tone="primary"
          className="absolute -bottom-1 -right-1 border-4 border-solid border-(--md-sys-color-primary-container)"
          onClick={() => fileRef.current?.click()}
        />
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={(event) => {
            pickPhoto(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </div>

      <div className="relative flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-2xl font-medium">
          {profile.name.trim() || t("account.noName")}
        </span>
        <span className="text-sm opacity-80">{t("account.hint")}</span>
        {profile.photo && (
          <button
            type="button"
            onClick={() => updateProfile({ photo: "" })}
            className="mt-1 flex cursor-pointer items-center gap-1.5 self-center border-none bg-transparent p-0 text-sm font-medium text-inherit underline-offset-4 hover:underline sm:self-start"
          >
            <Icon name="delete" size={16} />
            {t("account.removePhoto")}
          </button>
        )}
      </div>
    </section>
  );
}
