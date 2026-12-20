import SocialNetworkIcon, { getNetworkById } from "./SocialNetworkIcon";
import type { Brand } from "./SocialNetworkIcon";

const FALLBACK_BRAND: Brand = {
  fill: "var(--md-sys-color-primary)",
  glyph: "var(--md-sys-color-on-primary)",
};

/** The colours an app is known by, kept with it in socialNetworks.json */
export const brandOf = (id: string): Brand =>
  getNetworkById(id)?.brand ?? FALLBACK_BRAND;

/** The network's glyph, to be put on a circle filled with brandOf(id).fill */
export function BrandGlyph({
  id,
  color,
  stroke,
}: {
  id: string;
  color: string;
  stroke?: string;
}) {
  // Telegram draws its own circle inside the SVG, so keep it transparent
  return (
    <SocialNetworkIcon
      networkId={id}
      size={id === "telegram" ? 20 : 22}
      primaryColor={color}
      glyphStroke={stroke}
      backgroundColor="transparent"
      showBackground={id === "telegram"}
    />
  );
}
