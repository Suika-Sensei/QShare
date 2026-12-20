import { useCallback } from "react";
import { useTranslation } from "react-i18next";

/**
 * Most networks are brands and keep their name. The generic ones ("Phone
 * Number", playlists) are translated under "network.<id>"
 */
export function useNetworkName() {
  const { t } = useTranslation();

  return useCallback(
    (network: { id: string; name: string }) =>
      t(`network.${network.id}`, { defaultValue: network.name }),
    [t]
  );
}
