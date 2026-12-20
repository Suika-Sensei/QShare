import { memo, type CSSProperties } from "react";
import { useTranslation } from "react-i18next";
import { Switch } from "material-react";
import { reveal } from "@/hooks/reveal";
import { useNetworkName } from "@/i18n/useNetworkName";
import { useIsDarkTheme } from "@/hooks/useIsDarkTheme";
import { getNetworkById } from "@/components/SocialNetworkIcon";
import { NetworkTileFace, getTileStyle } from "@/components/NetworkTile";
import { RoundButton } from "@/components/ui";
import { shownValue } from "@/protocol/secrets";
import type { useSocialNetworks } from "@/context";

const SPARK_ANGLES = [0, 45, 90, 135, 180, 225, 270, 315];

interface Props {
  network: ReturnType<typeof useSocialNetworks>["networks"][number];
  /** It was pinned a moment ago */
  sparks: boolean;
  /** A tap on the tile; the element is where the big card grows from */
  onShowQr: (id: string, tile: HTMLElement) => void;
  onTogglePin: (id: string) => void;
  onToggle: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
}

/** One network of "My Networks": its tile, value and controls */
function NetworkCard({
  network,
  sparks,
  onShowQr,
  onTogglePin,
  onToggle,
  onEdit,
  onDelete,
}: Props) {
  const { t } = useTranslation();
  const networkName = useNetworkName();
  const isDark = useIsDarkTheme();
  const config = getNetworkById(network.id);
  if (!config) return null;

  // a password is dots here too, a Wi-Fi card shows the network name
  const value = shownValue(
    network.id,
    network.value || config.defaultValue || "",
  );

  return (
    <div
      ref={reveal}
      data-reveal
      className="flex min-w-0 flex-col overflow-hidden rounded-2xl"
      style={{
        backgroundColor: getTileStyle(network.id, isDark).surface,
        // a card far below the fold is not drawn until it is scrolled to;
        // the size keeps the scrollbar honest while it is skipped
        contentVisibility: "auto",
        containIntrinsicSize: "auto 210px",
      }}
    >
      <div className="relative">
        {/* Tap the tile for a QR code of just this link */}
        <div
          role="button"
          tabIndex={0}
          aria-label={t("networks.showQr")}
          onClick={(event) => onShowQr(network.id, event.currentTarget)}
          onKeyDown={(event) => {
            if (event.key !== "Enter" && event.key !== " ") return;
            event.preventDefault();
            onShowQr(network.id, event.currentTarget);
          }}
          className="relative flex h-32 cursor-pointer items-center justify-center px-2 transition-opacity duration-200"
          style={{ opacity: network.enabled ? 1 : 0.45 }}
        >
          <NetworkTileFace
            networkId={network.id}
            name={network.title || networkName(config)}
            cover={network.cover}
            isDark={isDark}
          />
        </div>
        <RoundButton
          icon="star"
          filled={network.pinned}
          label={t(network.pinned ? "networks.unpin" : "networks.pin")}
          aria-pressed={!!network.pinned}
          tone={network.pinned ? "primary" : "surface"}
          size="sm"
          className="absolute right-2 top-2 z-10 shadow-sm"
          onClick={() => onTogglePin(network.id)}
        />
        {sparks && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-6 top-6 z-20"
          >
            {SPARK_ANGLES.map((angle) => (
              <span
                key={angle}
                className="absolute -left-[3px] -top-[3px] h-1.5 w-1.5 animate-[spark_600ms_ease-out_forwards] rounded-full bg-[var(--md-sys-color-primary)]"
                style={{ "--angle": `${angle}deg` } as CSSProperties}
              />
            ))}
          </span>
        )}
      </div>

      {/* Value and controls */}
      <div className="relative z-10 flex flex-col items-center gap-1 bg-[var(--md-sys-color-surface-container)] p-2">
        <div className="w-full truncate text-center text-sm text-[var(--md-sys-color-on-surface-variant)]">
          {value || t("networks.notSpecified")}
        </div>
        <div className="flex w-full items-center justify-between">
          <RoundButton
            icon="edit"
            label={t("account.editText")}
            tone="accent"
            onClick={() => onEdit(network.id)}
          />
          <RoundButton
            icon="delete"
            label={t("common.delete")}
            tone="danger"
            onClick={() => onDelete(network.id)}
          />
          {/* a shop card is never in the code: nothing to switch on */}
          {!config.pinOnly && (
            <Switch
              selected={network.enabled}
              onChange={() => onToggle(network.id)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * The list holds every network a person has, which is hundreds of tiles
 * with their own patterns: without this, switching one on redraws them all
 */
export default memo(NetworkCard);
