import { useId } from "react";
import { Icon } from "material-react";
import { networks } from "@/data/networks";

export interface SocialNetworkIconProps {
  /** Social network ID from socialNetworks.json */
  networkId: string;
  /** Icon size in pixels */
  size?: number;
  /** Primary color (for SVG path or Material Icon) */
  primaryColor?: string;
  /** Gradient colors for the glyph (overrides primaryColor when 2+ colors) */
  glyphColors?: string[];
  /** Outline color for the glyph (SVG icons only) */
  glyphStroke?: string;
  /** Background circle color */
  backgroundColor?: string;
  /** Whether to show circular background */
  showBackground?: boolean;
  /** Additional CSS classes */
  className?: string;
  /** Additional inline styles */
  style?: React.CSSProperties;
}

/** Value types for social networks */
export type SocialNetworkValueType =
  | "number"
  | "username"
  | "@username"
  | "channel"
  | "@channel"
  | "mail"
  | "username|number"
  | "wallet"
  | "link"
  /** A loyalty card: digits that are shown, not dialled or opened */
  | "card"
  /** A Wi-Fi network: the code joins it, no address behind it */
  | "wifi"
  /** A password: never shown in plain text until somebody asks for it */
  | "secret"
  /** Any text the camera should read back */
  | "text";

/** Categories in the order they are shown */
export const CATEGORIES = [
  ["contacts", "Contacts"],
  ["messengers", "Messengers"],
  ["social", "Social networks"],
  ["video", "Video & streaming"],
  ["music", "Music & playlists"],
  ["gaming", "Gaming"],
  ["work", "Work & creativity"],
  ["learning", "Learning & hobbies"],
  ["shops", "Shops & loyalty"],
  ["payments", "Payments & support"],
  ["crypto", "Crypto"],
  ["utility", "Codes & passwords"],
] as const;

export type NetworkCategory = (typeof CATEGORIES)[number][0];

/** The colours an app is known by: `fill` may be a CSS gradient */
export interface Brand {
  fill: string;
  glyph: string;
  /** Outlines a glyph that would be lost on its own fill (Snapchat) */
  stroke?: string;
}

/** Shared backgrounds, for a network without a motif of its own */
export type TilePattern =
  | "pulse"
  | "envelope"
  | "gmail"
  | "wave"
  | "bubbles"
  | "rings"
  | "camera"
  | "glitch"
  | "feed"
  | "notes"
  | "controller"
  | "ghosts"
  | "play"
  | "zigzag"
  | "contrib"
  | "piston";

/** How a network's tile is painted in one theme */
export interface TileVariant {
  surface: string;
  /** Fill of the icon badge (solid color or CSS gradient) */
  badge: string;
  /** Glyph colors on top of the badge (2+ colors make a gradient) */
  glyph: string[];
  /** Outline for the glyph (for light glyphs on light badges) */
  glyphStroke?: string;
  /** Label color when the surface needs one other than the theme default */
  text?: string;
  /** Painted into the motif: the first replaces "A", the second "B" */
  colors: string[];
}

export interface NetworkTileStyle {
  pattern: TilePattern;
  light: TileVariant;
  dark: TileVariant;
}

/** How a value is shown to a camera or a till scanner */
export type CodeKind = "qr" | "auto" | "ean13" | "ean8" | "code128";

export interface NetworkConfig {
  id: string;
  name: string;
  iconType: "material" | "svg";
  iconName?: string;
  /**
   * One or two letters instead of a logo, for brands whose mark we do not
   * ship (a shop card looks like a card, not like a shopping trolley)
   */
  iconText?: string;
  viewBox?: string;
  svgPath?: string;
  /** Multi-colored SVG: each part keeps its own fill */
  svgParts?: {
    d: string;
    fill: string;
    stroke?: string;
    strokeWidth?: number;
  }[];
  hasCircleBackground?: boolean;
  defaultValue?: string;
  valueType?: SocialNetworkValueType;
  urlPrefix?: string;
  category: NetworkCategory;
  /** Can be added several times, each with its own name (e.g. playlists) */
  repeatable?: boolean;
  /** A local cover image can be chosen (playlists) */
  hasCover?: boolean;
  /**
   * Never goes into the shared code, only onto the pinned screen: a shop
   * card is for showing at the till, not for handing to a stranger
   */
  pinOnly?: boolean;
  /**
   * What is drawn for this network: a QR code by default, or the kind of
   * barcode the till expects. "auto" picks the barcode that fits the value,
   * for a card whose shop we do not know. A value that does not fit the
   * named kind (wrong length, a letter in it) falls back to Code 128
   */
  code?: CodeKind;
  /** Its own colours, read by brandOf */
  brand?: Brand;
  /**
   * Background of its tile: SVG markup for a 100x100 box, where "A" is the
   * soft colour of the tile and "B" the stronger one. The middle is covered
   * by the icon and the name, so the interesting parts sit around it
   */
  motif?: string;
  /** Colours of its tile, read by getTileStyle */
  tile?: NetworkTileStyle;
}

/** "website#k3j" -> "website": repeatable networks get a suffix per instance */
export function getBaseId(id: string): string {
  return id.split("#")[0];
}

// Get network configuration by ID
export function getNetworkById(id: string): NetworkConfig | undefined {
  return getAllNetworks().find((n) => n.id === getBaseId(id));
}

// Get all networks
export function getAllNetworks(): NetworkConfig[] {
  return networks();
}

export default function SocialNetworkIcon({
  networkId,
  size = 24,
  primaryColor = "var(--md-sys-color-primary)",
  backgroundColor = "var(--md-sys-color-primary-container)",
  showBackground = true,
  glyphColors,
  glyphStroke,
  className = "",
  style = {},
}: SocialNetworkIconProps) {
  const gradientId = useId();
  const hasGradient = !!glyphColors && glyphColors.length > 1;
  const glyphFill = hasGradient ? `url(#${gradientId})` : primaryColor;
  const gradientDefs = hasGradient ? (
    <defs>
      <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
        {glyphColors!.map((color, i) => (
          <stop
            key={i}
            offset={`${(i / (glyphColors!.length - 1)) * 100}%`}
            stopColor={color}
          />
        ))}
      </linearGradient>
    </defs>
  ) : null;
  const gradientText: React.CSSProperties = hasGradient
    ? {
        backgroundImage: `linear-gradient(135deg, ${glyphColors!.join(", ")})`,
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        WebkitTextFillColor: "transparent",
        color: "transparent",
      }
    : { color: primaryColor };
  const network = getNetworkById(networkId);

  if (!network) {
    return null;
  }

  // Container size (slightly larger than icon)
  const containerSize = size * 2;

  // A monogram: the brand's letters, drawn like a glyph
  if (network.iconText) {
    const letters = (
      <span
        aria-hidden="true"
        style={{
          ...gradientText,
          fontSize: size * (network.iconText.length > 2 ? 0.62 : 0.8),
          fontWeight: 700,
          letterSpacing: "-0.02em",
          lineHeight: 1,
          fontFamily: "inherit",
        }}
      >
        {network.iconText}
      </span>
    );

    if (showBackground) {
      return (
        <div
          className={`flex items-center justify-center rounded-full ${className}`}
          style={{
            width: containerSize,
            height: containerSize,
            backgroundColor,
            ...style,
          }}
        >
          {letters}
        </div>
      );
    }
    return (
      <span
        className={`inline-flex items-center justify-center ${className}`}
        style={{ width: size, height: size, ...style }}
      >
        {letters}
      </span>
    );
  }

  // For Material Icon
  if (network.iconType === "material" && network.iconName) {
    if (showBackground) {
      return (
        <div
          className={`flex items-center justify-center rounded-full ${className}`}
          style={{
            width: containerSize,
            height: containerSize,
            backgroundColor,
            ...style,
          }}
        >
          <Icon
            name={network.iconName}
            style={{ ...gradientText, fontSize: size * 1.4 }}
          />
        </div>
      );
    }

    return (
      <Icon
        name={network.iconName}
        className={className}
        style={{ ...gradientText, fontSize: size, ...style }}
      />
    );
  }

  // Multi-colored SVG icons (e.g. Gmail)
  if (network.svgParts && network.viewBox) {
    const parts = (svgSize: number) => (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={svgSize}
        height={svgSize}
        viewBox={network.viewBox}
      >
        {network.svgParts!.map((part, i) => (
          <path
            key={i}
            d={part.d}
            fill={part.fill}
            stroke={part.stroke}
            strokeWidth={part.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    );

    if (showBackground) {
      return (
        <div
          className={`flex items-center justify-center rounded-full ${className}`}
          style={{
            width: containerSize,
            height: containerSize,
            backgroundColor,
            ...style,
          }}
        >
          {parts(size * 1.3)}
        </div>
      );
    }

    return (
      <span className={className} style={style}>
        {parts(size)}
      </span>
    );
  }

  // For SVG icons
  if (network.iconType === "svg" && network.svgPath && network.viewBox) {
    // Telegram has a special structure with circle inside SVG
    if (network.hasCircleBackground) {
      const svgSize = showBackground ? size * 1.8 : size;
      return (
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={svgSize}
          height={svgSize}
          viewBox={network.viewBox}
          className={`rounded-full ${className}`}
          style={style}
        >
          {gradientDefs}
          <defs>
            <linearGradient
              id={`bg-${gradientId}`}
              x1="50%"
              x2="50%"
              y1="0%"
              y2="100%"
            >
              <stop offset="0%" stopColor={backgroundColor} />
              <stop offset="100%" stopColor={backgroundColor} />
            </linearGradient>
          </defs>
          <g fill="none" fillRule="evenodd">
            <circle cx="8" cy="8" r="8" fill={`url(#bg-${gradientId})`} />
            <path fill={glyphFill} d={network.svgPath} />
          </g>
        </svg>
      );
    }

    // Other SVG icons - with external container
    const iconSize = size * 1.3;

    if (showBackground) {
      return (
        <div
          className={`flex items-center justify-center rounded-full ${className}`}
          style={{
            width: containerSize,
            height: containerSize,
            backgroundColor,
            ...style,
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width={iconSize}
            height={iconSize}
            viewBox={network.viewBox}
            fill={glyphFill}
            overflow={glyphStroke ? "visible" : undefined}
          >
            {gradientDefs}
            <path
              d={network.svgPath}
              {...(glyphStroke
                ? {
                    stroke: glyphStroke,
                    strokeWidth: 1.1,
                    strokeLinejoin: "round" as const,
                    paintOrder: "stroke",
                  }
                : {})}
            />
          </svg>
        </div>
      );
    }

    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox={network.viewBox}
        fill={glyphFill}
        overflow={glyphStroke ? "visible" : undefined}
        className={className}
        style={style}
      >
        {gradientDefs}
        <path
          d={network.svgPath}
          {...(glyphStroke
            ? {
                stroke: glyphStroke,
                strokeWidth: 1.1,
                strokeLinejoin: "round" as const,
                paintOrder: "stroke",
              }
            : {})}
        />
      </svg>
    );
  }

  return null;
}
