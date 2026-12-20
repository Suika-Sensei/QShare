import { useMemo, useRef, useState, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import { linkOf } from "@/protocol/linkOf";
import { giveBinaryFile, shareText } from "@/platform/files";
import { CodeNotice, QRCode } from "@/components/QRCode";
import { SocialNetworkIcon } from "@/components/SocialNetworkIcon";
import { MoreNetworksDialog } from "@/components/SocialNetworkPicker";
import { getTileStyle } from "@/components/NetworkTile";
import { useMD3Colors } from "@/theme/colors";
import { useIsDarkTheme } from "@/hooks/useIsDarkTheme";

const BACKGROUND = { color: "#FFFFFF" };

/** How many network icons the strip under the code shows */
const MAX_ICONS = 6;

/** The card itself: purple, rounded, with the waves clipped to it */
export const CARD_CLASS =
  "share-card relative flex flex-col items-center overflow-hidden rounded-[36px] bg-(--md-sys-color-primary-container)";

export interface CardNetwork {
  id: string;
  name: string;
  value: string;
  cover?: string;
}

interface ContactsCardProps {
  data: string;
  networks: CardNetwork[];
  /** Smaller parts, for the card on the home screen */
  compact?: boolean;
  /** So many networks that the photo no longer fits into one code */
  tooMany?: boolean;
  /** Parts appear one after another: for the card that grows full screen */
  intro?: boolean;
  codeRef?: Ref<HTMLDivElement>;
  /** Width of the white code box (CSS length); by default it fills the card */
  codeWidth?: string;
  /** Makes the icon strip the network picker: tap an icon to add or remove
      it, the rest are behind "+N" */
  picker?: {
    networks: CardNetwork[];
    selectedIds: Set<string>;
    onToggle: (id: string) => void;
    onSetMany: (ids: string[], on: boolean) => void;
  };
}

/** Code, networks inside it and the two copy buttons */
export default function ContactsCard({
  data,
  networks,
  tooMany = false,
  compact = false,
  intro = false,
  codeRef,
  codeWidth,
  picker,
}: ContactsCardProps) {
  // dark ink of the current accent: a camera reads it on white as well as black
  const colors = useMD3Colors();
  const isDark = useIsDarkTheme();
  const ink =
    (isDark ? colors.onPrimary : colors.onPrimaryContainer) || "#4D3D75";
  const dots = useMemo(
    () => ({
      dots: { color: ink, type: "rounded" as const },
      squares: { color: ink, type: "extra-rounded" as const },
      corners: { color: ink, type: "dot" as const },
    }),
    [ink],
  );
  const strip = picker ? picker.networks : networks;
  const hidden = strip.length - MAX_ICONS;
  const [moreOpen, setMoreOpen] = useState(false);
  const { t } = useTranslation();
  const [copied, setCopied] = useState<"all" | "png" | "share" | null>(null);
  const when = (animation: string) => (intro ? animation : "");

  // the card itself, for saving it as a picture
  const rootRef = useRef<HTMLDivElement>(null);
  const stubRef = useRef<HTMLDivElement>(null);
  const [saving, setSaving] = useState(false);

  /** The whole card as it looks on screen, written out as a PNG */
  const savePng = async () => {
    const card = rootRef.current?.closest(".share-card") ?? rootRef.current;
    if (!card || saving) return;
    setSaving(true);
    try {
      // loaded only when somebody actually saves a card
      const { toPng } = await import("html-to-image");
      // the picture ends where the card does: the stub is left out, and so
      // is the space it took, or the PNG would end in an empty strip
      const box = card.getBoundingClientRect();
      const stub = stubRef.current?.getBoundingClientRect().height ?? 0;
      const height = Math.round(box.height - stub);
      const url = await toPng(card as HTMLElement, {
        pixelRatio: 2,
        width: Math.round(box.width),
        height,
        style: { height: `${height}px` },
        // the tear-off stub is the app's own buttons, not part of the card
        filter: (node) => node !== stubRef.current,
      });
      giveBinaryFile(
        "qshare-card.png",
        "image/png",
        url.slice(url.indexOf(",") + 1),
        true,
      );
      setCopied("png");
      setTimeout(() => setCopied(null), 1600);
    } catch {
      // nothing saved: leave the button as it was
    } finally {
      setSaving(false);
    }
  };

  // "all": readable list of every contact. "code": exactly what the QR holds
  const buttons = [
    {
      id: "all" as const,
      label: t("share.copyAll"),
      icon: "content_copy",
      text: networks
        .map(({ id, name, value }) => `${name}: ${linkOf(id, value) || "—"}`)
        .join("\n"),
    },
    {
      id: "png" as const,
      label: t("share.savePng"),
      icon: "download",
      text: "",
    },
    {
      id: "share" as const,
      label: t("contacts.share"),
      icon: "share",
      // a link opens for anybody; the code of the app only means something
      // to the app, so a readable list goes instead
      text: data.startsWith("HTTP") ? data : "",
    },
  ];

  const copyButton = (
    { id, label, icon, text }: (typeof buttons)[number],
    className: string,
  ) => (
    <button
      key={id}
      type="button"
      aria-label={label}
      title={label}
      onClick={(event) => {
        event.stopPropagation(); // a tap elsewhere on the card opens or closes it
        if (id === "png") {
          savePng();
          return;
        }
        if (id !== "share") {
          navigator.clipboard.writeText(text).then(() => setCopied(id));
          return;
        }
        shareText(text || buttons[0].text).then(
          (shared) => !shared && setCopied(id),
        );
      }}
      className={`flex cursor-pointer items-center justify-center border-0 p-0 transition-all duration-200 active:scale-90 ${className}`}
    >
      <Icon
        name={copied === id ? "check" : icon}
        className={
          id === "png" && saving
            ? "animate-[slow-spin_1s_linear_infinite]"
            : ""
        }
      />
    </button>
  );

  // the picker has bigger, separate icons: they are buttons
  const icon = picker ? "h-9 w-9" : compact ? "h-8 w-8" : "h-10 w-10";

  return (
    <div
      ref={rootRef}
      className={`flex w-full flex-col items-center ${compact ? "gap-3 p-3" : "gap-4 p-4"}`}
    >
      {/* Soft circles and a wave behind everything */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 130"
        preserveAspectRatio="xMidYMid slice"
        className="pointer-events-none absolute inset-0 h-full w-full animate-[card-backdrop-zoom_900ms_cubic-bezier(0.2,0,0,1)_both] fill-(--md-sys-color-primary)"
      >
        <circle cx="4" cy="18" r="17" opacity="0.18" />
        <circle cx="100" cy="8" r="24" opacity="0.14" />
        <path d="M0 52C22 38 42 66 64 54s28-8 36-2v78H0z" opacity="0.3" />
        <path d="M0 96c20-14 44 14 66 0s24-6 34-4v38H0z" opacity="0.35" />
      </svg>

      <div
        style={codeWidth ? { width: codeWidth } : undefined}
        className={`relative aspect-square w-full rounded-[28px] bg-white shadow-lg ${compact ? "p-2.5" : "p-3.5"} ${when("animate-[card-rise_500ms_cubic-bezier(0.2,0,0,1.2)_250ms_both]")}`}
      >
        <div
          ref={codeRef}
          className={`h-full w-full [&_canvas]:h-full [&_canvas]:w-full [&_div]:h-full [&_div]:w-full [&_svg]:h-full [&_svg]:w-full ${when("animate-[card-qr-reveal_800ms_cubic-bezier(0.3,0,0,1)_450ms_both]")}`}
        >
          {networks.length === 0 || tooMany ? (
            <CodeNotice
              icon={tooMany ? "error" : "link_off"}
              title={t(tooMany ? "share.tooBig" : "share.empty")}
              hint={t(tooMany ? "share.tooBigHint" : "share.emptyHint")}
            />
          ) : (
          /* drawn large and scaled down by CSS, so the modules stay even */
          <QRCode
            data={data}
            width={1000}
            height={1000}
            dotsOptions={dots.dots}
            cornersSquareOptions={dots.squares}
            cornersDotOptions={dots.corners}
            backgroundOptions={BACKGROUND}
          />
          )}
        </div>
      </div>

      {/* What is inside the code */}
      <div
        className={`relative flex items-center justify-center ${picker ? "w-fit gap-1.5 rounded-full bg-[color-mix(in_srgb,var(--md-sys-color-surface)_55%,transparent)] p-1.5 shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--md-sys-color-on-primary-container)_18%,transparent)]" : compact ? "h-9" : "h-14"} ${when("animate-[card-rise_450ms_cubic-bezier(0.2,0,0,1.4)_550ms_both]")}`}
      >
        {strip.slice(0, MAX_ICONS).map((network, i) => {
          const on = !picker || picker.selectedIds.has(network.id);
          const circle = (
            <span
              title={network.name}
              className={`flex ${icon} shrink-0 ${picker ? "" : "-ml-2 first:ml-0"} ${picker || intro ? "animate-[pop-in_350ms_cubic-bezier(0.2,0,0,1.6)_backwards]" : ""} items-center justify-center overflow-hidden rounded-full border-2 border-solid bg-white transition-[opacity,filter,border-color] duration-200 ${on ? (picker ? "border-(--md-sys-color-primary)" : "border-(--md-sys-color-primary-container)") : "border-[color-mix(in_srgb,var(--md-sys-color-on-primary-container)_30%,transparent)] opacity-55 grayscale"}`}
              style={{ animationDelay: `${(picker ? 1500 : 700) + i * 70}ms` }}
            >
              {network.cover ? (
                <img
                  src={network.cover}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <SocialNetworkIcon
                  networkId={network.id}
                  size={20}
                  primaryColor={getTileStyle(network.id, false).glyph[0]}
                  glyphColors={getTileStyle(network.id, false).glyph}
                  glyphStroke={getTileStyle(network.id, false).glyphStroke}
                  backgroundColor="transparent"
                  showBackground={false}
                />
              )}
            </span>
          );
          if (!picker) return <span key={network.id}>{circle}</span>;
          return (
            <button
              key={network.id}
              type="button"
              aria-label={network.name}
              aria-pressed={on}
              title={network.name}
              onClick={(event) => {
                event.stopPropagation(); // a tap on the card itself opens it
                picker.onToggle(network.id);
              }}
              className="relative flex shrink-0 cursor-pointer border-none bg-transparent p-0 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,2)] hover:scale-110 active:scale-[0.82] active:duration-75"
            >
              {circle}
              {on && (
                <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 animate-[badge-pop_250ms_cubic-bezier(0.2,0,0,1.8)] items-center justify-center rounded-full border-2 border-solid border-(--md-sys-color-surface-container-high) bg-(--md-sys-color-primary) text-(--md-sys-color-on-primary)">
                  <Icon name="check" className="text-[10px]!" />
                </span>
              )}
            </button>
          );
        })}
        {hidden > 0 &&
          (() => {
            const chip = `${picker ? "" : "-ml-2"} flex ${picker ? "h-9 min-w-9" : compact ? "h-8 min-w-8" : "h-10 min-w-10"} items-center justify-center rounded-full border-2 border-solid border-(--md-sys-color-primary-container) bg-[var(--md-sys-color-primary)] px-1.5 text-sm font-medium text-(--md-sys-color-on-primary)`;
            if (!picker) return <span className={chip}>+{hidden}</span>;
            const rest = strip.slice(MAX_ICONS);
            const chosen = rest.filter((n) =>
              picker.selectedIds.has(n.id),
            ).length;
            return (
              <>
                <button
                  type="button"
                  aria-label={t("share.more")}
                  title={t("share.more")}
                  onClick={(event) => {
                    event.stopPropagation();
                    setMoreOpen(true);
                  }}
                  className={`${chip} relative cursor-pointer transition-transform duration-200 active:scale-[0.82] active:duration-75`}
                >
                  +{hidden}
                  {chosen > 0 && (
                    <span className="absolute -bottom-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full border-2 border-solid border-(--md-sys-color-primary-container) bg-(--md-sys-color-on-primary-container) px-0.5 text-[10px] text-(--md-sys-color-primary-container)">
                      {chosen}
                    </span>
                  )}
                </button>
                <MoreNetworksDialog
                  open={moreOpen}
                  onClose={() => setMoreOpen(false)}
                  networks={rest}
                  selectedIds={picker.selectedIds}
                  onToggle={picker.onToggle}
                  onSetMany={picker.onSetMany}
                />
              </>
            );
          })()}
      </div>

      {/* A tear-off ticket stub with the card's actions */}
      <div
        ref={stubRef}
        className={`relative border-0 ${compact ? "-mx-3 -mb-3 w-[calc(100%+1.5rem)]" : "-mx-4 -mb-4 w-[calc(100%+2rem)]"} border-t-2 border-dashed border-[color-mix(in_srgb,var(--md-sys-color-on-primary-container)_45%,transparent)]`}
      >
        <div className="grid grid-cols-3">
          {buttons.map((button, i) =>
            copyButton(
              button,
              `${compact ? "h-12" : "h-16"} rounded-none ${i ? "border-l-2 border-dashed border-l-[color-mix(in_srgb,var(--md-sys-color-on-primary-container)_35%,transparent)]" : ""} ${
                copied === button.id
                  ? "bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)"
                  : "bg-transparent text-[var(--md-sys-color-on-primary-container)]"
              }`,
            ),
          )}
        </div>
      </div>
    </div>
  );
}
