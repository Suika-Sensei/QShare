import { useMemo } from "react";
import { barcode, type BarcodeKind } from "./encode";

interface Props {
  value: string;
  /** The kind the network asks for; guessed when it is not given */
  kind?: BarcodeKind;
  /** Colour of the bars; the background is always white */
  ink?: string;
  /** Digits under the code; off on a small tile */
  showText?: boolean;
  className?: string;
}

const HEIGHT = 100;
const QUIET = 10;

/** A shop card as a line of bars the till can read */
export default function Barcode({
  value,
  kind,
  ink = "#111111",
  showText = true,
  className = "",
}: Props) {
  const bars = useMemo(() => barcode(value, kind), [value, kind]);
  if (!bars) return null;

  const width = bars.total + QUIET * 2;
  // EAN keeps its guard bars taller than the digits around them
  const guards =
    bars.kind === "code128"
      ? []
      : bars.kind === "ean13"
        ? [0, 1, 2, 28, 29, 30, 56, 57, 58]
        : [0, 1, 2, 22, 23, 24, 42, 43, 44];

  let x = QUIET;
  const rects = bars.widths.map((run, i) => {
    const at = x;
    x += run;
    if (i % 2 === 1) return null; // every second run is a space
    const long = !showText || guards.includes(i);
    return (
      <rect
        key={i}
        x={at}
        y={0}
        width={run}
        height={long ? HEIGHT : HEIGHT - 12}
        fill={ink}
      />
    );
  });

  return (
    <svg
      className={`h-full w-full ${className}`}
      viewBox={`0 0 ${width} ${HEIGHT + (showText ? 16 : 0)}`}
      role="img"
      aria-label={bars.text}
    >
      <rect width={width} height={HEIGHT + (showText ? 16 : 0)} fill="#FFFFFF" />
      {rects}
      {showText && (
        <text
          x={width / 2}
          y={HEIGHT + 13}
          fill={ink}
          fontSize="13"
          fontFamily="monospace"
          letterSpacing="1"
          textAnchor="middle"
        >
          {bars.text}
        </text>
      )}
    </svg>
  );
}
