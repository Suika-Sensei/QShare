import LZString from "lz-string";
import { decodeShare } from "@/protocol/qshareProtocol";
import { shareSites } from "@/protocol/shareOrigin";
import { addScan, type ScanResult } from "./useScanHistory";

/**
 * Somebody's card has arrived - read off the camera, taken over
 * Bluetooth, it makes no difference. Understands it, writes it into the
 * history and hands back what to show
 */
export function receiveShare(text: string): ScanResult {
  const result = decodeShare(text, shareSites());
  // codes made by older versions of the app are LZString-compressed
  const legacy = !result && LZString.decompressFromBase64(text);
  const found: ScanResult = {
    // release builds keep only what was understood
    raw: __DEBUG__ ? text : undefined,
    isShare: !!(result || legacy),
    author: result?.kind === "ok" ? result.profile : undefined,
    notice:
      result?.kind === "newer" ? "newer" : result?.partial ? "partial" : null,
    text: result
      ? JSON.stringify(result.kind === "ok" ? result.entries : [])
      : legacy || text,
  };
  addScan(found);
  return found;
}
