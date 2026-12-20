import { getNetworkById } from "@/components/SocialNetworkIcon";
import type { TilePattern, TileVariant } from "@/components/SocialNetworkIcon";

/** Colours and pattern of every network's tile live in socialNetworks.json */
export type { TilePattern, TileVariant };

const FALLBACK_STYLE: TileVariant = {
  surface: "var(--md-sys-color-surface-container-high)",
  badge: "var(--md-sys-color-primary)",
  glyph: ["var(--md-sys-color-on-primary)"],
  colors: ["var(--md-sys-color-primary-container)"],
};

export function getTileStyle(networkId: string, isDark: boolean): TileVariant {
  const tile = getNetworkById(networkId)?.tile;
  if (!tile) return FALLBACK_STYLE;
  return isDark ? tile.dark : tile.light;
}

/** Which of the shared patterns a network falls back to without a motif */
export const getTilePattern = (networkId: string): TilePattern =>
  getNetworkById(networkId)?.tile?.pattern ?? "wave";
