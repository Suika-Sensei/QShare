import { useMemo, type RefObject } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import { CodeNotice, QRCode } from "@/components/QRCode";
import { ProfileMenu } from "@/components/ProfileSwitcher";
import type { ShareMode } from "@/components/NfcCard";
import { useMD3Colors } from "@/theme/colors";
import { useIsDarkTheme } from "@/hooks/useIsDarkTheme";
import CardBack from "./CardBack";
import { LOGO_LIMIT } from "@/components/QRCode/renderPng";
import { useProfile } from "@/hooks/useProfile";

interface Props {
  ref: RefObject<HTMLDivElement | null>;
  data: string;
  /** How many networks are in the code */
  count: number;
  /** The largest the card gets, px */
  size: number;
  codeRef: RefObject<HTMLDivElement | null>;
  /** Turned to the NFC / Bluetooth side */
  flipped: boolean;
  mode: ShareMode;
  onFlipBack: () => void;
  /** Nothing is switched on: the card asks for it instead of a code */
  empty?: boolean;
  /** So many networks that the photo no longer fits: say so, don't drop it */
  tooMany?: boolean;
  onOpenNetworks?: () => void;
  /** The full screen card is over this one */
  covered: boolean;
  coverFade: string;
  onOpen: (card: HTMLElement) => void;
}

/** The square QR card of a phone screen */
export default function PhoneCard({
  ref,
  data,
  count,
  size,
  codeRef,
  flipped,
  mode,
  onFlipBack,
  covered,
  coverFade,
  onOpen,
  empty,
  tooMany,
  onOpenNetworks,
}: Props) {
  const { t } = useTranslation();
  const colors = useMD3Colors();
  const isDark = useIsDarkTheme();
  // dark modules on white: many scanners can't read a light-on-dark code
  const ink =
    (isDark ? colors.onPrimary : colors.onPrimaryContainer) || "#4D3D75";
  const dotsOptions = useMemo(
    () => ({ color: ink, type: "rounded" as const }),
    [ink],
  );
  const cornersSquareOptions = useMemo(
    () => ({ color: ink, type: "extra-rounded" as const }),
    [ink],
  );
  const cornersDotOptions = useMemo(
    () => ({ color: ink, type: "dot" as const }),
    [ink],
  );
  const backgroundOptions = useMemo(() => ({ color: "#FFFFFF" }), []);
  const imageOptions = useMemo(
    () => ({ crossOrigin: "anonymous", margin: 4, imageSize: 0.3 }),
    [],
  );

  // the person's photo in the middle, and the app's own icon when there is
  // none; a dense code has no modules to spare, so it goes without
  const profile = useProfile();
  const logo =
    data.length > LOGO_LIMIT ? undefined : profile.photo || "/icon.svg";


  return (
    <div
      ref={ref}
      className="relative aspect-square animate-[pop-in_500ms_cubic-bezier(0.2,0,0,1.3)_backwards] [perspective:1000px]"
      style={{
        width: `min(90cqw, 100cqh, ${size}px)`,
      }}
    >
      {/* Profiles: a list right above the code */}
      <div className="absolute inset-x-0 top-0 z-20 -translate-y-1/2">
        <ProfileMenu />
      </div>
      {/* How many networks are in the code; a tap opens it large */}
      <span
        key={count}
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-3 left-1/2 z-10 flex -translate-x-1/2 animate-[badge-pop_300ms_cubic-bezier(0.2,0,0,2)] items-center gap-1 rounded-full bg-[var(--md-sys-color-primary)] px-3 py-1 text-xs font-medium text-(--md-sys-color-on-primary) shadow-md transition-opacity duration-300 ${
          flipped || covered ? "opacity-0" : ""
        }`}
      >
        <Icon name="hub" size={14} />
        {count}
        <Icon name="open_in_full" size={14} />
      </span>
      <div
        className="relative h-full w-full transition-transform duration-700 ease-[cubic-bezier(0.4,0,0.2,1)] [transform-style:preserve-3d]"
        style={{ transform: flipped ? "rotateY(180deg)" : undefined }}
      >
        {/* Front: QR code */}
        <div
          role="button"
          aria-label={t("share.openFullscreen")}
          tabIndex={flipped ? -1 : 0}
          onClick={(event) => {
            if (ref.current?.dataset.swiped) return;
            onOpen(event.currentTarget);
          }}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            onOpen(event.currentTarget);
          }}
          className={`absolute inset-0 cursor-pointer rounded-[18%] bg-(--md-sys-color-primary-container) p-4 shadow-lg [-webkit-backface-visibility:hidden] [backface-visibility:hidden] ${coverFade} ${covered ? "opacity-0" : ""}`}
        >
          <div
            ref={codeRef}
            className="h-full w-full rounded-[12%] bg-white p-3 [&_canvas]:h-full [&_canvas]:w-full [&_div]:h-full [&_div]:w-full [&_svg]:h-full [&_svg]:w-full"
          >
            {empty ? (
              <CodeNotice
                icon="link_off"
                title={t("share.empty")}
                hint={t("share.emptyHint")}
                action={onOpenNetworks ? t("networks.title") : undefined}
                onAction={onOpenNetworks}
              />
            ) : tooMany ? (
              <CodeNotice
                icon="error"
                title={t("share.tooBig")}
                hint={t("share.tooBigHint")}
              />
            ) : (
            /* drawn large and scaled down by CSS: module size is rounded
                      to whole pixels, which left a wide empty border */
            <QRCode
              data={data}
              width={1000}
              height={1000}
              dotsOptions={dotsOptions}
              cornersSquareOptions={cornersSquareOptions}
              cornersDotOptions={cornersDotOptions}
              backgroundOptions={backgroundOptions}
              image={logo}
              imageOptions={imageOptions}
            />
            )}
          </div>
        </div>
        <CardBack
          mode={mode}
          shown={flipped}
          data={data}
          name={profile.name || "QShare"}
          onClick={onFlipBack}
        />
      </div>
    </div>
  );
}
