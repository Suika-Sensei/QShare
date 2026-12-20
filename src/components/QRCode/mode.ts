import type { Mode } from "qr-code-styling";

/**
 * Characters a QR code can keep in its alphanumeric mode: 5.5 bits each
 * instead of 8, and 4296 of them fit instead of 2953. The whole protocol is
 * built out of them on purpose (see crates/qshare-core/README.md), so saying
 * so here is what makes a long list of networks fit at all
 */
const ALPHANUMERIC = /^[0-9A-Z $%*+\-./:]*$/;

/** The mode to encode with, or undefined to let the library decide */
export const qrMode = (data: string): Mode | undefined =>
  ALPHANUMERIC.test(data) ? "Alphanumeric" : undefined;

/** How many characters still fit, by mode and by error correction */
const ROOM: Record<string, Record<string, number>> = {
  Alphanumeric: { L: 4296, M: 3391, Q: 2420, H: 1852 },
  Byte: { L: 2953, M: 2331, Q: 1663, H: 1273 },
};

/** False when no QR code of that kind can hold the data */
export const qrFits = (data: string, level: string): boolean =>
  data.length <= ROOM[qrMode(data) ? "Alphanumeric" : "Byte"][level];
