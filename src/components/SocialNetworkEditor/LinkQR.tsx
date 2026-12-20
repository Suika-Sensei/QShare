import { useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import { QRCode, QRFullscreen } from "@/components/QRCode";
import { Barcode } from "@/components/Barcode";
import { NetworkTileBackground, getTileStyle } from "@/components/NetworkTile";
import {
  SocialNetworkIcon,
  getNetworkById,
} from "@/components/SocialNetworkIcon";
import { useIsDarkTheme } from "@/hooks/useIsDarkTheme";
import { giveBinaryFile, shareText } from "@/platform/files";
import { isSecret, mask, parseWifi } from "@/protocol/secrets";

export interface LinkQRProps {
  networkId: string;
  /** Full address, readable by any phone camera */
  url: string;
  title: string;
  cover?: string;
  /** What the code holds, when it is not the address itself */
  data?: string;
  origin: DOMRect;
  onClose: () => void;
  onClosing?: () => void;
}

/**
 * The brand color, darkened until a camera can tell it from white
 * (contrast of at least 5:1)
 */
export function readableOnWhite(color: string): string {
  const hex = /^#([0-9a-f]{6})$/i.exec(color)?.[1];
  if (!hex) return "#1F1F1F";

  let rgb = [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const luminance = () => {
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  while (1.05 / (luminance() + 0.05) < 5) {
    rgb = rgb.map((v) => Math.floor(v * 0.9));
  }
  return `#${rgb.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
}

/** A share card with the QR code of one plain link, without the protocol */
export default function LinkQR({
  networkId,
  url,
  title,
  cover,
  data: content,
  origin,
  onClose,
  onClosing,
}: LinkQRProps) {
  const { t } = useTranslation();
  const isDark = useIsDarkTheme();
  const tile = getTileStyle(networkId, isDark);
  // the code itself is always dark on white, whatever the theme
  const ink = readableOnWhite(getTileStyle(networkId, false).glyph[0]);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [saving, setSaving] = useState(false);
  // the row of buttons: it marks where the card ends on the saved picture
  const barRef = useRef<HTMLDivElement>(null);
  // what this network is drawn as comes from socialNetworks.json
  const kind = getNetworkById(networkId)?.code ?? "qr";

  const options = useMemo(
    () => ({
      dots: { color: ink, type: "rounded" as const },
      squares: { color: ink, type: "extra-rounded" as const },
      corners: { color: ink, type: "dot" as const },
      background: { color: "#FFFFFF" },
    }),
    [ink],
  );

  // The QR library keeps one byte per character, so anything else (Cyrillic)
  // has to be percent-encoded, which leaves the address the same
  const data = content ?? url.replace(/[^\x20-\x7E]+/g, encodeURIComponent);
  // "tel:" and "mailto:" are for the phone, people don't need to read them.
  // A password is dots until it is asked for, a Wi-Fi card shows its name
  const type = getNetworkById(networkId)?.valueType;
  const secret = isSecret(networkId);
  const wifi = type === "wifi" ? parseWifi(url) : null;
  // a password is hidden until somebody asks for it
  const hideable = secret || !!wifi?.password;
  const shown = secret
    ? revealed
      ? url
      : mask(url)
    : wifi
      ? revealed && wifi.password
        ? `${wifi.ssid} · ${wifi.password}`
        : wifi.ssid
      : url.replace(/^(https?:\/\/(www\.)?|tel:|mailto:)/, "");

  /** The card as it looks on screen, written out as a PNG */
  const savePng = async () => {
    const card = barRef.current?.closest(".share-card");
    if (!card || saving) return;
    setSaving(true);
    try {
      // loaded only when somebody actually saves a card
      const { toPng } = await import("html-to-image");
      // the buttons are the app, not the card: they are left out, and so is
      // the space they took, or the picture would end in an empty strip
      const box = card.getBoundingClientRect();
      const bar = barRef.current?.getBoundingClientRect().height ?? 0;
      // the card's own bottom padding plus the gap above the buttons
      const height = Math.round(box.height - bar - 16);
      const png = await toPng(card as HTMLElement, {
        pixelRatio: 2,
        width: Math.round(box.width),
        height,
        style: { height: `${height}px` },
        filter: (node) => node !== barRef.current,
      });
      giveBinaryFile(
        `qshare-${networkId}.png`,
        "image/png",
        png.slice(png.indexOf(",") + 1),
        true,
      );
      setSaved(true);
      setTimeout(() => setSaved(false), 1600);
    } catch {
      // nothing saved: leave the button as it was
    } finally {
      setSaving(false);
    }
  };

  const round =
    "flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-on-surface)] shadow-md transition-transform active:scale-95 disabled:opacity-60";

  return (
    <QRFullscreen
      origin={origin}
      onClose={onClose}
      onClosing={onClosing}
      flip
      cardClassName="share-card relative flex w-[min(100vw-2rem,100vh-15rem,24rem)] flex-col items-center gap-4 overflow-hidden rounded-[36px] p-5 shadow-2xl"
    >
      <div
        className="absolute inset-0"
        style={{ backgroundColor: tile.surface }}
      >
        <div className="absolute inset-0 animate-[card-backdrop-zoom_900ms_cubic-bezier(0.2,0,0,1)_both]">
          <NetworkTileBackground networkId={networkId} isDark={isDark} />
        </div>
      </div>

      <div className="relative flex w-full flex-col items-center gap-2">
        <div className="relative">
          {[0, 1].map((i) => (
            <span
              key={i}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 animate-[card-ring_1.2s_ease-out_both] rounded-full border-2 border-solid opacity-0"
              style={{
                borderColor: tile.glyph[0],
                animationDelay: `${450 + i * 250}ms`,
              }}
            />
          ))}
          <div className="flex animate-[card-badge-in_700ms_cubic-bezier(0.2,0,0,1.5)_150ms_both]">
            {cover ? (
              <img
                src={cover}
                alt=""
                className="h-16 w-16 rounded-full border-4 border-solid border-white object-cover shadow-md"
              />
            ) : (
              <SocialNetworkIcon
                networkId={networkId}
                size={32}
                primaryColor={tile.glyph[0]}
                glyphColors={tile.glyph}
                glyphStroke={tile.glyphStroke}
                backgroundColor="transparent"
                style={{
                  ...(tile.badge.startsWith("linear")
                    ? { backgroundImage: tile.badge }
                    : { backgroundColor: tile.badge }),
                  boxShadow: "0 4px 14px rgba(0, 0, 0, 0.18)",
                }}
              />
            )}
          </div>
        </div>
        <span
          className="max-w-full animate-[card-rise_450ms_cubic-bezier(0.2,0,0,1)_300ms_both] truncate text-xl font-semibold"
          style={{ color: tile.text ?? "var(--md-sys-color-on-surface)" }}
        >
          {title}
        </span>
      </div>

      <div
        className={`relative w-full animate-[card-rise_500ms_cubic-bezier(0.2,0,0,1.2)_250ms_both] rounded-[28px] bg-white p-4 shadow-lg ${
          kind === "qr" ? "aspect-square" : "aspect-[5/3]"
        }`}
      >
        <div className="h-full w-full animate-[card-qr-reveal_800ms_cubic-bezier(0.3,0,0,1)_450ms_both] [&_canvas]:h-full [&_canvas]:w-full [&_div]:h-full [&_div]:w-full [&_svg]:h-full [&_svg]:w-full">
          {kind !== "qr" ? (
            // black bars only: the red laser at a till cannot see colour
            <Barcode value={url} kind={kind === "auto" ? undefined : kind} ink="#111111" />
          ) : (
          <QRCode
            data={data}
            width={1000}
            height={1000}
            dotsOptions={options.dots}
            cornersSquareOptions={options.squares}
            cornersDotOptions={options.corners}
            backgroundOptions={options.background}
          />
          )}
        </div>
      </div>

      <div
        ref={barRef}
        className="relative flex w-full items-center justify-center gap-2"
      >
      <button
        type="button"
        aria-label={t("scan.copy")}
        onClick={(event) => {
          event.stopPropagation(); // the rest of the screen closes the card
          navigator.clipboard.writeText(url).then(() => setCopied(true));
        }}
        className="relative flex min-w-0 animate-[card-rise_450ms_cubic-bezier(0.2,0,0,1.4)_550ms_backwards] cursor-pointer items-center gap-2 rounded-full border-none bg-[var(--md-sys-color-surface)] py-2.5 pl-4 pr-3 text-sm text-[var(--md-sys-color-on-surface)] shadow-md transition-transform active:scale-95"
      >
        <span className="min-w-0 truncate">{shown}</span>
        {/* the key restarts the bounce when the icon changes */}
        <span
          key={String(copied)}
          className={`flex ${copied ? "animate-[badge-pop_300ms_cubic-bezier(0.2,0,0,2)]" : ""}`}
        >
          <Icon name={copied ? "check" : "content_copy"} size={18} />
        </span>
      </button>

        {hideable && (
          <button
            type="button"
            aria-label={t(revealed ? "editor.hide" : "editor.reveal")}
            className={`${round} animate-[card-rise_450ms_cubic-bezier(0.2,0,0,1.4)_575ms_backwards]`}
            onClick={(event) => {
              event.stopPropagation();
              setRevealed(!revealed);
            }}
          >
            <Icon name={revealed ? "visibility_off" : "visibility"} size={20} />
          </button>
        )}

        <button
          type="button"
          aria-label={t("contacts.share")}
          className={`${round} animate-[card-rise_450ms_cubic-bezier(0.2,0,0,1.4)_600ms_backwards]`}
          onClick={(event) => {
            event.stopPropagation(); // the rest of the screen closes the card
            // the "WIFI:" string means nothing in a chat: send the two parts
            shareText(
              wifi
                ? [wifi.ssid, wifi.password].filter(Boolean).join("\n")
                : url,
            );
          }}
        >
          <Icon name="share" size={20} />
        </button>

        <button
          type="button"
          aria-label={t("share.savePng")}
          disabled={saving}
          className={`${round} animate-[card-rise_450ms_cubic-bezier(0.2,0,0,1.4)_650ms_backwards]`}
          onClick={(event) => {
            event.stopPropagation();
            savePng();
          }}
        >
          <span
            key={String(saved)}
            className={`flex ${saved ? "animate-[badge-pop_300ms_cubic-bezier(0.2,0,0,2)]" : ""}`}
          >
            <Icon name={saved ? "check" : "download"} size={20} />
          </span>
        </button>
      </div>
    </QRFullscreen>
  );
}
