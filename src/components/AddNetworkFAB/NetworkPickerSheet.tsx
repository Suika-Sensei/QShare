import { reveal } from "@/hooks/reveal";
import { useTranslation } from "react-i18next";
import { useNetworkName } from "@/i18n/useNetworkName";
import { Fragment, useState } from "react";
import { BottomSheet } from "material-react";
import { getNetworkById, CATEGORIES } from "@/components/SocialNetworkIcon";
import { NetworkTileFace, getTileStyle } from "@/components/NetworkTile";
import { useSocialNetworks } from "@/context";
import { useIsDarkTheme } from "@/hooks/useIsDarkTheme";
import { RoundButton, SearchField } from "@/components/ui";

/** The "Add network" list. Opened by the FAB on Home, and by the
 * welcome screens, which have no room for a floating button */
export default function NetworkPickerSheet({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [searchTerm, setSearchTerm] = useState("");
  const { addNetwork, getAvailableNetworks } = useSocialNetworks();
  const isDark = useIsDarkTheme();
  const { t } = useTranslation();
  const networkName = useNetworkName();

  const filteredNetworks = getAvailableNetworks().filter((networkId) => {
    const network = getNetworkById(networkId);
    if (!network) return false;
    // found by the translated name as well as by the original one
    const names = `${network.name} ${networkName(network)}`.toLowerCase();
    return names.includes(searchTerm.trim().toLowerCase());
  });

  const close = () => {
    setSearchTerm("");
    onClose();
  };

  const handleAddNetwork = (networkId: string) => {
    addNetwork(networkId);
    close();
  };

  return (
    <BottomSheet open={open} onClose={close} height="full">
      <div className="flex min-h-0 flex-col">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="m-0 text-xl font-medium text-[var(--md-sys-color-on-surface)]">
            {t("networks.add")}
          </h2>
          <RoundButton
            icon="close"
            label={t("common.close")}
            onClick={close}
          />
        </div>
        <SearchField value={searchTerm} onChange={setSearchTerm} />
        <div
          className="mt-4 grid min-h-0 grid-cols-3 gap-3 overflow-y-auto [scrollbar-width:thin] [scrollbar-color:var(--md-sys-color-outline)_transparent] sm:grid-cols-4"
          style={{ maxHeight: "calc(90vh - 200px)" }}
        >
          {CATEGORIES.map(([category]) => {
            const inCategory = filteredNetworks.filter(
              (id) => getNetworkById(id)?.category === category,
            );
            if (inCategory.length === 0) return null;

            return (
              <Fragment key={category}>
                <h3
                  ref={reveal}
                  data-reveal
                  className="col-span-full m-0 mt-1 text-sm font-medium text-[var(--md-sys-color-on-surface-variant)]"
                >
                  {t(`categories.${category}`)}
                </h3>
                {inCategory.map((networkId) => {
                  const network = getNetworkById(networkId);
                  if (!network) return null;
                  const tileStyle = getTileStyle(networkId, isDark);

                  return (
                    <button
                      key={networkId}
                      ref={reveal}
                      data-reveal
                      onClick={() => handleAddNetwork(networkId)}
                      className="relative flex aspect-square min-w-0 flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-none px-2 py-3 text-center text-[var(--md-sys-color-on-surface)] cursor-pointer transition-transform duration-150 active:scale-95"
                      style={{ backgroundColor: tileStyle.surface }}
                    >
                      <NetworkTileFace
                        networkId={networkId}
                        name={networkName(network)}
                        isDark={isDark}
                      />
                    </button>
                  );
                })}
              </Fragment>
            );
          })}
          {filteredNetworks.length === 0 && (
            <p className="col-span-full m-0 rounded-2xl bg-[var(--md-sys-color-surface-container-high)] px-4 py-3 text-sm text-[var(--md-sys-color-on-surface-variant)]">
              {t("networks.noneFound")}
            </p>
          )}
        </div>
      </div>
    </BottomSheet>
  );
}
