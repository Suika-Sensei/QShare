import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { EmptyState } from "@/components/ui";
import { QRCode } from "@/components/QRCode";
import {
  SocialNetworkIcon,
  getNetworkById,
} from "@/components/SocialNetworkIcon";
import LinkQR, {
  readableOnWhite,
} from "@/components/SocialNetworkEditor/LinkQR";
import { NetworkTileBackground, getTileStyle } from "@/components/NetworkTile";
import { Barcode } from "@/components/Barcode";
import { useSocialNetworks } from "@/context";
import { useNetworkName } from "@/i18n/useNetworkName";
import { useIsDarkTheme } from "@/hooks/useIsDarkTheme";
import { linkOf } from "@/protocol/linkOf";
import { isSecret, shownValue } from "@/protocol/secrets";

interface Pinned {
  id: string;
  name: string;
  value: string;
  cover?: string;
}

/** Pinned contacts, each with a code of its own: one tap to show just that one */
export default function PinnedScreen() {
  const { t } = useTranslation();
  const { networks } = useSocialNetworks();
  const networkName = useNetworkName();
  const isDark = useIsDarkTheme();
  const [open, setOpen] = useState<{ id: string; rect: DOMRect } | null>(null);
  const [closing, setClosing] = useState(false);

  const pinned = useMemo(
    () =>
      networks.flatMap((n): Pinned[] => {
        const config = getNetworkById(n.id);
        // a shop card is never "on" (it stays out of the shared code), but
        // pinning it is the whole point: it belongs here
        if (!config || !n.pinned) return [];
        if (!config.pinOnly && !n.enabled) return [];
        const value = n.value || config.defaultValue || "";
        return [
          {
            id: n.id,
            name: n.title || networkName(config),
            value,
            cover: n.cover,
          },
        ];
      }),
    [networks, networkName],
  );

  const current = pinned.find((p) => p.id === open?.id);

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-4 px-4 pb-6 pt-[clamp(0.75rem,5vh,3rem)]">
        {pinned.length === 0 ? (
          <EmptyState
            className="flex-1 items-center pb-16"
            icon="push_pin"
            title={t("pinned.empty")}
            hint={t("pinned.emptyHint")}
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {pinned.map((item, i) => (
              <PinnedCard
                key={item.id}
                item={item}
                index={i}
                isDark={isDark}
                hidden={open?.id === item.id && !closing}
                onOpen={(rect) => setOpen({ id: item.id, rect })}
              />
            ))}
          </div>
        )}
      </div>

      {open && current && (
        <LinkQR
          networkId={current.id}
          url={linkOf(current.id, current.value) || current.value}
          title={current.name}
          cover={current.cover}
          origin={open.rect}
          onClosing={() => setClosing(true)}
          onClose={() => {
            setOpen(null);
            setClosing(false);
          }}
        />
      )}
    </div>
  );
}

/** The card of one contact, in the colours of its network like the editor's */
function PinnedCard({
  item,
  index,
  isDark,
  hidden,
  onOpen,
}: {
  item: Pinned;
  index: number;
  isDark: boolean;
  hidden: boolean;
  onOpen: (rect: DOMRect) => void;
}) {
  const { t } = useTranslation();
  const tile = getTileStyle(item.id, isDark);
  const ink = readableOnWhite(getTileStyle(item.id, false).glyph[0]);
  const kind = getNetworkById(item.id)?.code ?? "qr";
  const options = useMemo(
    () => ({
      dots: { color: ink, type: "rounded" as const },
      squares: { color: ink, type: "extra-rounded" as const },
      corners: { color: ink, type: "dot" as const },
    }),
    [ink],
  );

  return (
    <button
      type="button"
      aria-label={item.name}
      onClick={(event) =>
        onOpen(
          event.currentTarget
            .querySelector("[data-qr]")!
            .getBoundingClientRect(),
        )
      }
      style={{
        animationDelay: `${index * 70}ms`,
        // a card below the fold is not drawn until it is scrolled to
        contentVisibility: "auto",
        containIntrinsicSize: "auto 240px",
      }}
      className={`relative flex animate-[card-rise_450ms_cubic-bezier(0.2,0,0,1.2)_backwards] cursor-pointer flex-col items-center gap-2 overflow-hidden rounded-3xl border-none p-3 shadow-lg transition-transform duration-150 active:scale-95 ${
        hidden ? "opacity-0" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className="absolute inset-0"
        style={{ backgroundColor: tile.surface }}
      >
        <span className="absolute inset-0">
          <NetworkTileBackground networkId={item.id} isDark={isDark} />
        </span>
      </span>

      <span className="relative flex w-full items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full">
          {item.cover ? (
            <img
              src={item.cover}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            <SocialNetworkIcon
              networkId={item.id}
              size={18}
              primaryColor={tile.glyph[0]}
              glyphColors={tile.glyph}
              glyphStroke={tile.glyphStroke}
              backgroundColor="transparent"
              style={
                tile.badge.startsWith("linear")
                  ? { backgroundImage: tile.badge }
                  : { backgroundColor: tile.badge }
              }
            />
          )}
        </span>
        <span
          className="min-w-0 truncate text-sm font-semibold"
          style={{ color: tile.text ?? "var(--md-sys-color-on-surface)" }}
        >
          {item.name}
        </span>
      </span>

      <span
        data-qr
        className={`relative block w-full rounded-2xl bg-white p-2 shadow-md [&_canvas]:h-full [&_canvas]:w-full [&_div]:h-full [&_div]:w-full [&_svg]:h-full [&_svg]:w-full ${
          kind === "qr" ? "aspect-square" : "aspect-[5/3]"
        } ${
          // a password must not be readable from across the room: the code
          // is only sharp once the card is opened
          isSecret(item.id) ? "[&>*]:blur-[3px]" : ""
        }`}
      >
        {kind !== "qr" ? (
          <Barcode value={item.value} kind={kind === "auto" ? undefined : kind} ink="#111111" showText={false} />
        ) : (
        <QRCode
          data={linkOf(item.id, item.value) || item.value}
          width={1000}
          height={1000}
          dotsOptions={options.dots}
          cornersSquareOptions={options.squares}
          cornersDotOptions={options.corners}
          backgroundOptions={{ color: "#FFFFFF" }}
        />
        )}
      </span>

      <span
        className="relative w-full truncate text-xs"
        style={{ color: tile.text ?? "var(--md-sys-color-on-surface)" }}
      >
        {shownValue(item.id, item.value) || t("scan.notProvided")}
      </span>
    </button>
  );
}
