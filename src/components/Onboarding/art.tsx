import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import { QRCode } from "@/components/QRCode";
import { Barcode } from "@/components/Barcode";
import { Avatar } from "@/components/ui";
import { BrandGlyph, brandOf } from "@/components/SocialNetworkIcon/brand";
import { NetworkPickerSheet } from "@/components/AddNetworkFAB";
import EditNetworkDialog from "@/components/SocialNetworkEditor/EditNetworkDialog";
import { useSocialNetworks } from "@/context";
import { getNetworkById } from "@/components/SocialNetworkIcon";
import { useNetworkName } from "@/i18n/useNetworkName";
import {
  photoFromFile,
  updateProfile,
  useProfile,
} from "@/hooks/useProfile";
import { applyTheme } from "@/hooks/theme";
import { useBlockNext } from "./gate";
import { useIsDarkTheme } from "@/hooks/useIsDarkTheme";

/**
 * The pictures of the welcome screens. All of them are drawn out of the
 * app's own parts and colours - no screenshots, so they follow the theme,
 * the accent and the language, and stay sharp at any size
 */

/** A ring quietly growing out of the middle, like the NFC waves on Home */
function Ring({ delay = 0 }: { delay?: number }) {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-0 rounded-full border-2 border-solid border-[var(--md-sys-color-primary)] animate-[card-ring_3600ms_ease-out_infinite]"
      style={{ animationDelay: `${delay}ms` }}
    />
  );
}

/** Grey bar standing in for a line of somebody's text */
function Bar({ w, dim }: { w: string; dim?: boolean }) {
  return (
    <span
      className={`block h-2 rounded-full ${
        dim
          ? "bg-[var(--md-sys-color-on-surface-variant)] opacity-30"
          : "bg-[var(--md-sys-color-on-surface)] opacity-60"
      }`}
      style={{ width: w }}
    />
  );
}

export function WelcomeArt() {
  return (
    <div className="relative flex h-[180px] w-[180px] items-center justify-center">
      <Ring />
      <Ring delay={1200} />
      <Ring delay={2400} />
      <span className="flex h-[136px] w-[136px] animate-[float_5s_ease-in-out_infinite] items-center justify-center rounded-[40px] bg-[var(--md-sys-color-primary-container)]">
        <img src="/icon.svg" alt="" className="h-20 w-20" draggable={false} />
      </span>
    </div>
  );
}

export function LanguageArt() {
  return (
    <div className="relative flex h-[160px] w-[160px] items-center justify-center">
      <span
        aria-hidden="true"
        className="absolute inset-0 animate-[slow-spin_20s_linear_infinite] rounded-full border-2 border-dashed border-[var(--md-sys-color-primary)] opacity-50"
      />
      <span className="flex h-[112px] w-[112px] animate-[float_6s_ease-in-out_infinite] items-center justify-center rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
        <Icon name="translate" className="text-[52px]" />
      </span>
    </div>
  );
}

/**
 * Light and dark side by side, each a little picture of the app wearing
 * that theme - and the picture is the switch, so the slide needs no
 * separate control underneath
 */
export function ThemeArt() {
  const isDark = useIsDarkTheme();
  const card =
    "relative flex h-[112px] w-[82px] cursor-pointer flex-col gap-2 rounded-2xl border-[3px] border-solid p-2.5 shadow-md transition-[transform,border-color] duration-300 active:scale-95";
  const tick = (
    <span className="absolute -right-2 -top-2 flex h-6 w-6 animate-[badge-pop_280ms_cubic-bezier(0.2,0,0,1.8)] items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)">
      <Icon name="check" size={14} />
    </span>
  );
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        aria-pressed={!isDark}
        onClick={() => applyTheme("light")}
        className={`${card} bg-white ${
          isDark
            ? "-rotate-6 border-transparent opacity-80"
            : "scale-105 border-[var(--md-sys-color-primary)]"
        }`}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#ECE6F6] text-[#65558f]">
          <Icon name="light_mode" size={15} />
        </span>
        <span className="h-7 rounded-lg bg-[#65558f]" />
        <span className="h-1.5 w-full rounded-full bg-black/15" />
        <span className="h-1.5 w-2/3 rounded-full bg-black/10" />
        {!isDark && tick}
      </button>
      <button
        type="button"
        aria-pressed={isDark}
        onClick={() => applyTheme("dark")}
        className={`${card} bg-[#1c1b20] ${
          isDark
            ? "scale-105 border-[var(--md-sys-color-primary)]"
            : "rotate-6 border-transparent opacity-80"
        }`}
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#4a4458] text-[#d8c9ff]">
          <Icon name="dark_mode" size={15} />
        </span>
        <span className="h-7 rounded-lg bg-[#d8c9ff]" />
        <span className="h-1.5 w-full rounded-full bg-white/25" />
        <span className="h-1.5 w-2/3 rounded-full bg-white/15" />
        {isDark && tick}
      </button>
    </div>
  );
}

/** The QR card of the Share screen, built the same way it is built there */
export function ShareArt() {
  return (
    <div className="relative animate-[float_6s_ease-in-out_infinite]">
      <div className="rounded-[26px] bg-[var(--md-sys-color-primary-container)] p-3 shadow-lg">
        <div className="h-[132px] w-[132px] overflow-hidden rounded-[18px] bg-white p-2 [&_canvas]:h-full [&_canvas]:w-full [&_div]:h-full [&_div]:w-full [&_svg]:h-full [&_svg]:w-full">
          <QRCode
            data="QSHARE"
            width={600}
            height={600}
            dotsOptions={{ color: "#4D3D75", type: "rounded" }}
            cornersSquareOptions={{ color: "#4D3D75", type: "extra-rounded" }}
            cornersDotOptions={{ color: "#4D3D75", type: "dot" }}
            backgroundOptions={{ color: "#FFFFFF" }}
          />
        </div>
      </div>
      <span className="absolute -bottom-3 left-1/2 flex -translate-x-1/2 animate-[badge-pop_400ms_cubic-bezier(0.2,0,0,2)_600ms_backwards] items-center gap-1 rounded-full bg-[var(--md-sys-color-primary)] px-3 py-1 text-xs font-medium text-(--md-sys-color-on-primary) shadow-md">
        <Icon name="hub" size={14} />3
      </span>
    </div>
  );
}

/** The viewfinder of the Scan tab, with a code falling into it */
export function ScanArt() {
  const corner =
    "absolute h-5 w-5 border-[3px] border-solid border-[var(--md-sys-color-primary)]";
  return (
    <div className="relative flex h-[180px] w-[180px] items-center justify-center rounded-[32px] bg-[var(--md-sys-color-surface-container)]">
      <div className="relative h-[120px] w-[120px]">
        <span className={`${corner} left-0 top-0 rounded-tl-lg border-b-0 border-r-0`} />
        <span className={`${corner} right-0 top-0 rounded-tr-lg border-b-0 border-l-0`} />
        <span className={`${corner} bottom-0 left-0 rounded-bl-lg border-r-0 border-t-0`} />
        <span className={`${corner} bottom-0 right-0 rounded-br-lg border-l-0 border-t-0`} />
        <span className="absolute inset-1.5 overflow-hidden rounded-md">
          <Icon
            name="qr_code_2"
            size={100}
            className="absolute inset-0 m-auto h-fit w-fit animate-[qr-drift_3600ms_ease-in-out_infinite] text-[var(--md-sys-color-primary)]"
          />
          {/* a thin bar of light, not a solid block */}
          <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 animate-[scan-line_3600ms_ease-in-out_infinite] rounded-full bg-[var(--md-sys-color-primary)] shadow-[0_0_14px_4px_var(--md-sys-color-primary)] opacity-70" />
        </span>
      </div>
    </div>
  );
}

/** Saved people, with one more landing on top of the pile */
export function ContactsArt() {
  const row =
    "flex w-[220px] items-center gap-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] p-3";
  return (
    <div className="flex flex-col gap-2">
      <div className={`${row} animate-[row-land_4500ms_ease-in-out_infinite]`}>
        <Avatar photo="" name="Q" size={36} />
        <span className="flex flex-col gap-1.5">
          <Bar w="92px" />
          <Bar w="64px" dim />
        </span>
        <span className="ml-auto flex h-6 w-6 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)">
          <Icon name="check" size={14} />
        </span>
      </div>
      <div className={`${row} opacity-70`}>
        <Avatar photo="" name="A" size={36} />
        <span className="flex flex-col gap-1.5">
          <Bar w="74px" />
          <Bar w="52px" dim />
        </span>
      </div>
      <div className={`${row} opacity-40`}>
        <Avatar photo="" name="M" size={36} />
        <span className="flex flex-col gap-1.5">
          <Bar w="84px" />
          <Bar w="46px" dim />
        </span>
      </div>
    </div>
  );
}


/**
 * The shop slide: a loyalty card held over the scanner at the till, with the
 * red beam running along the bars
 */
export function ShopsArt() {
  return (
    <div className="relative flex w-[240px] flex-col items-center">
      {/* the card itself */}
      <div className="relative z-10 flex w-[200px] animate-[card-rise_600ms_cubic-bezier(0.2,0,0,1.2)_both] flex-col gap-2 rounded-2xl bg-[var(--md-sys-color-surface-container-high)] p-3 shadow-lg">
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)">
            <Icon name="shopping_cart" size={15} />
          </span>
          <Bar w="70px" />
          <span className="ml-auto flex h-5 w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
            <Icon name="star" size={12} filled />
          </span>
        </span>
        <span className="relative block h-[56px] w-full overflow-hidden rounded-lg bg-white px-2 py-1">
          <Barcode value="4820012345670" kind="ean13" showText={false} />
          {/* the beam of the scanner */}
          <span className="pointer-events-none absolute inset-y-0 left-0 w-[14px] animate-[beam-sweep_2600ms_ease-in-out_infinite] bg-[#FF3B30] opacity-60 blur-[2px]" />
        </span>
      </div>

      {/* the scanner at the counter */}
      <div className="relative -mt-2 flex h-[76px] w-[170px] items-start justify-center rounded-b-[28px] rounded-t-xl bg-[var(--md-sys-color-surface-container-highest)] pt-3 shadow-inner">
        <span className="h-1.5 w-20 rounded-full bg-[var(--md-sys-color-outline-variant)]" />
        <span className="absolute bottom-3 flex items-center gap-1 text-[var(--md-sys-color-on-surface-variant)]">
          <Icon name="point_of_sale" size={18} />
          <Icon
            name="check_circle"
            size={16}
            filled
            className="animate-[badge-pop_2600ms_ease-in-out_infinite] text-[var(--md-sys-color-primary)]"
          />
        </span>
      </div>
    </div>
  );
}

/** The business card somebody else sees: banner, photo, name */
/**
 * The profile slide: a small live profile card. The photo button and the
 * name field are the real thing, and the tour waits for a name
 */
export function AccountArt() {
  const { t } = useTranslation();
  const profile = useProfile();
  const photoRef = useRef<HTMLInputElement>(null);
  const named = profile.name.trim() !== "";
  useBlockNext(!named);

  const pickPhoto = async (file?: File) => {
    if (!file) return;
    try {
      updateProfile({ photo: await photoFromFile(file) });
    } catch {
      // not a picture: nothing to show
    }
  };

  return (
    <div className="w-[240px] overflow-hidden rounded-3xl bg-[var(--md-sys-color-surface-container)] shadow-lg">
      <div
        className="relative h-[86px] bg-gradient-to-br from-[var(--md-sys-color-primary)] to-[var(--md-sys-color-tertiary)] bg-cover bg-center"
        style={
          profile.banner ? { backgroundImage: `url(${profile.banner})` } : undefined
        }
      >
        <span
          aria-hidden="true"
          className="absolute -right-6 -top-8 h-24 w-24 rounded-full bg-white opacity-10"
        />
        <span
          aria-hidden="true"
          className="absolute -bottom-10 -left-4 h-24 w-24 rounded-full bg-black opacity-10"
        />
        <span className="absolute -bottom-7 left-1/2 flex -translate-x-1/2 items-center justify-center rounded-full border-4 border-solid border-[var(--md-sys-color-surface-container)]">
          <Avatar photo={profile.photo} name={profile.name || "?"} size={56} />
          <button
            type="button"
            aria-label={t(profile.photo ? "account.photo" : "account.addPhoto")}
            onClick={() => photoRef.current?.click()}
            className="absolute -bottom-0.5 -right-0.5 flex h-6 w-6 cursor-pointer items-center justify-center rounded-full border-none bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] transition-transform duration-150 active:scale-90"
          >
            <Icon name="photo_camera" size={13} />
          </button>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(event) => {
              pickPhoto(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </span>
      </div>
      <div className="flex flex-col items-center gap-1 px-4 pb-4 pt-9">
        <input
          type="text"
          autoComplete="name"
          maxLength={60}
          value={profile.name}
          onChange={(event) => updateProfile({ name: event.target.value })}
          placeholder={t("account.namePh")}
          className="w-full rounded-xl border-none bg-transparent px-2 py-1.5 text-center text-base font-medium text-[var(--md-sys-color-on-surface)] outline-none transition-colors duration-200 placeholder:font-normal placeholder:text-[var(--md-sys-color-on-surface-variant)] placeholder:opacity-70 focus:bg-[var(--md-sys-color-surface-container-highest)]"
        />
        {/* an underline that fills in once there is a name */}
        <span
          className={`h-0.5 rounded-full transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1.4)] ${
            named
              ? "w-16 bg-[var(--md-sys-color-primary)]"
              : "w-28 bg-[var(--md-sys-color-outline-variant)]"
          }`}
        />
      </div>
    </div>
  );
}

export function SecurityArt() {
  return (
    <div className="relative flex h-[150px] w-[150px] items-center justify-center">
      <Ring />
      <Ring delay={1800} />
      <span className="relative flex h-[104px] w-[104px] items-center justify-center rounded-[34px] bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
        <Icon name="lock" filled className="text-[44px]" />
        <span className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)">
          <Icon name="fingerprint" size={20} />
        </span>
      </span>
    </div>
  );
}

/** A network's round badge in its own brand colour, as in "My networks" */
function Bubble({ id, size = 36 }: { id: string; size?: number }) {
  const brand = brandOf(id);
  return (
    <span
      className="flex shrink-0 items-center justify-center rounded-full"
      style={{ width: size, height: size, background: brand.fill }}
    >
      <BrandGlyph id={id} color={brand.glyph} />
    </span>
  );
}

/**
 * The tour slide: the bottom bar of the app, with the pill walking from
 * tab to tab and the name of the visited tab underneath
 */
export function NavArt() {
  const tabs = ["home", "contacts", "person", "settings"];
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="relative flex items-center gap-0 rounded-[28px] bg-[var(--md-sys-color-surface-container)] px-2 py-2.5">
        {/* the pill the app slides under the chosen tab */}
        <span
          aria-hidden="true"
          className="absolute left-2 top-1/2 h-10 w-[58px] -translate-y-1/2 rounded-full bg-[var(--md-sys-color-secondary-container)] animate-[nav-hop_7200ms_cubic-bezier(0.2,0,0,1.2)_infinite]"
        />
        {tabs.map((tab) => (
          <span
            key={tab}
            className="relative flex w-[58px] justify-center text-[var(--md-sys-color-on-surface-variant)]"
          >
            <Icon name={tab} size={24} />
          </span>
        ))}
      </div>
      <span className="h-1.5 w-20 rounded-full bg-[var(--md-sys-color-outline-variant)]" />
    </div>
  );
}

/**
 * The first-network slide. The "+" is the real thing: it opens the app's
 * own network list, and the slide holds the tour here until one network
 * has a value
 */
export function NetworkArt() {
  const { networks, pendingEditId, clearPendingEdit } = useSocialNetworks();
  const [picking, setPicking] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const filled = networks.some((network) => network.value.trim() !== "");
  useBlockNext(!filled);

  // a network just picked goes straight to its "type your handle" dialog
  useEffect(() => {
    if (!pendingEditId) return;
    setEditing(pendingEditId);
    clearPendingEdit();
  }, [pendingEditId, clearPendingEdit]);

  // the newest one, so adding another swaps what the slide shows
  const added = networks.length ? networks[networks.length - 1] : undefined;
  // the drawn stand-ins below it, never repeating the real one
  const ghosts = ["telegram", "instagram", "whatsapp"]
    .filter((id) => id !== added?.id)
    .slice(0, 2);

  const row =
    "flex w-[216px] items-center gap-3 rounded-2xl bg-[var(--md-sys-color-surface-container)] p-2.5";
  const { t } = useTranslation();
  const networkName = useNetworkName();
  return (
    <div className="relative flex flex-col items-center gap-2 pb-6 pr-16">
      {/* what was really added lands on top of the drawn ones */}
      {added && (
        <div
          key={added.id}
          className={`${row} animate-[net-land_520ms_cubic-bezier(0.2,0,0,1.3)]`}
        >
          <Bubble id={added.id} />
          <span className="flex min-w-0 flex-col text-left">
            <span className="truncate text-sm font-medium text-[var(--md-sys-color-on-surface)]">
              {added.title || networkName(getNetworkById(added.id)!)}
            </span>
            <span className="truncate text-xs text-[var(--md-sys-color-on-surface-variant)]">
              {added.value || t("networks.notSpecified")}
            </span>
          </span>
        </div>
      )}
      {ghosts.map((id, i) => (
        <div
          key={id}
          className={`${row} ${
            added || i > 0
              ? "opacity-50"
              : "animate-[net-drop_5200ms_ease-in-out_infinite]"
          }`}
        >
          <Bubble id={id} />
          <span className="flex flex-col gap-1.5">
            <Bar w={i ? "78px" : "92px"} />
            <Bar w={i ? "46px" : "58px"} dim />
          </span>
        </div>
      ))}
      {/* the add button, bottom right, exactly where it sits in the app */}
      <button
        type="button"
        aria-label={t("networks.add")}
        onClick={() => setPicking(true)}
        className={`absolute bottom-0 right-0 flex h-14 w-14 cursor-pointer items-center justify-center rounded-2xl border-none bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] shadow-lg transition-transform duration-150 active:scale-90 ${
          filled ? "" : "animate-[fab-call_5200ms_ease-out_infinite]"
        }`}
      >
        <Icon name={filled ? "check" : "add"} size={28} />
      </button>

      <NetworkPickerSheet open={picking} onClose={() => setPicking(false)} />
      <EditNetworkDialog
        networkId={editing}
        onClose={() => setEditing(null)}
      />
    </div>
  );
}
