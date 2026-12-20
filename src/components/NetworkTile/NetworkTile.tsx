import { memo, useMemo } from "react";
import {
  SocialNetworkIcon,
  getNetworkById,
} from "@/components/SocialNetworkIcon";
import { renderTilePattern } from "./patterns";
import { getTilePattern, getTileStyle } from "./tileStyles";

export { getTileStyle };

interface NetworkTileFaceProps {
  networkId: string;
  name: string;
  isDark: boolean;
  /** Local image that replaces the pattern */
  cover?: string;
}

/** The network's own pattern, stretched over the parent */
function TileBackground({
  networkId,
  isDark,
}: {
  networkId: string;
  isDark: boolean;
}) {
  const tileStyle = getTileStyle(networkId, isDark);
  const pattern = getTilePattern(networkId);
  // Static markup from socialNetworks.json, painted with this theme's
  // colours. Kept between renders: with a long list this ran on every
  // keystroke in the search field
  const motif = useMemo(
    () =>
      getNetworkById(networkId)
        ?.motif?.replace(/="A"/g, `="${tileStyle.colors[0]}"`)
        .replace(/="B"/g, `="${tileStyle.colors[1] ?? tileStyle.colors[0]}"`),
    [networkId, tileStyle.colors],
  );

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 100 100"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      {motif ? (
        <g dangerouslySetInnerHTML={{ __html: motif }} />
      ) : (
        renderTilePattern(pattern, tileStyle.colors)
      )}
    </svg>
  );
}

/** The same tile is drawn again and again in the list: it only changes
    when its network or the theme does */
export const NetworkTileBackground = memo(TileBackground);

/** Background pattern, icon badge and name; the parent provides the surface */
export function NetworkTileFace({
  networkId,
  name,
  isDark,
  cover,
}: NetworkTileFaceProps) {
  const tileStyle = getTileStyle(networkId, isDark);
  const isGradient = tileStyle.badge.startsWith("linear");

  return (
    <>
      {cover ? (
        <>
          <img
            src={cover}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
          />
          {/* Keeps the name readable on any picture */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
        </>
      ) : (
        <NetworkTileBackground networkId={networkId} isDark={isDark} />
      )}
      <div className="relative z-10 flex w-full flex-col items-center gap-3">
        <SocialNetworkIcon
          networkId={networkId}
          size={20}
          primaryColor={tileStyle.glyph[0]}
          glyphColors={tileStyle.glyph}
          glyphStroke={tileStyle.glyphStroke}
          backgroundColor="transparent"
          showBackground={true}
          style={{
            backgroundImage: isGradient ? tileStyle.badge : undefined,
            backgroundColor: isGradient ? undefined : tileStyle.badge,
            boxShadow: isDark
              ? "0 0 0 3px rgba(255, 255, 255, 0.16)"
              : "0 0 0 3px rgba(255, 255, 255, 0.9)",
          }}
        />
        <span
          className="w-full truncate text-center text-xs font-medium leading-4"
          style={{
            color: cover
              ? "#FFFFFF"
              : (tileStyle.text ?? "var(--md-sys-color-on-surface)"),
          }}
        >
          {name}
        </span>
      </div>
    </>
  );
}
