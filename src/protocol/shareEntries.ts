import { getBaseId, getNetworkById } from "@/components/SocialNetworkIcon";
import { normalizeValue } from "./normalize";
import type { ShareEntry } from "./qshareProtocol";

/** Switched-on networks as records of a code; pinned go first */
export function shareEntries(
  networks: {
    id: string;
    value: string;
    title?: string;
    enabled: boolean;
    pinned?: boolean;
  }[],
): ShareEntry[] {
  return [...networks]
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned))
    .flatMap((n): ShareEntry[] => {
      const config = getNetworkById(n.id);
      // `pinOnly` (a shop card) is kept for its owner, never handed over
      if (!config || config.pinOnly || !n.enabled) return [];
      const value = n.value || config.defaultValue || "";
      return [
        [getBaseId(n.id), normalizeValue(config.valueType, value), n.title],
      ];
    });
}
