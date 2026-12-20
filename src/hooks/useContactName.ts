import { useTranslation } from "react-i18next";
import { getNetworkById } from "@/components/SocialNetworkIcon";
import { useNetworkName } from "@/i18n/useNetworkName";
import type { Contact } from "@/protocol/readContacts";

/** Names that came from the app are translated, custom titles are kept */
export function useContactName() {
  const { t } = useTranslation();
  const networkName = useNetworkName();
  return ({ id, name }: Contact) => {
    const config = getNetworkById(id);
    if (!config) {
      return name === "Unknown network" ? t("scan.unknownNetwork") : name;
    }
    return name === config.name ? networkName(config) : name;
  };
}
