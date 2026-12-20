import { useState } from "react";
import { useTranslation } from "react-i18next";
import { SideSheet, Icon } from "material-react";
import { AddNetworkFAB } from "@/components/AddNetworkFAB";
import { SocialNetworkEditor } from "@/components/SocialNetworkEditor";
import LinkQR, {
  type LinkQRProps,
} from "@/components/SocialNetworkEditor/LinkQR";
import { useSocialNetworks } from "@/context";
import { CountBadge, SearchField } from "@/components/ui";

/** Header button of the big screen layout: "My Networks" in a right side sheet */
export default function NetworksSheet() {
  const { t } = useTranslation();
  const { networks } = useSocialNetworks();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  // lives here, not in the editor: the sheet goes away when a card is shown
  const [card, setCard] = useState<Omit<LinkQRProps, "onClose"> | null>(null);

  const close = () => {
    setOpen(false);
    setSearch("");
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex cursor-pointer items-center gap-2 rounded-full border-none bg-[var(--md-sys-color-surface-container-high)] py-2.5 pl-4 pr-3 text-sm font-medium text-[var(--md-sys-color-on-surface)] shadow-lg transition-transform duration-200 active:scale-95"
      >
        <Icon name="hub" size={20} />
        {t("nav.networks")}
        <CountBadge count={networks.length} />
      </button>

      <SideSheet
        open={open}
        onClose={close}
        side="right"
        width="min(100vw, 680px)"
      >
        <h2 className="m-0 flex items-center gap-2 text-[22px] font-normal text-[var(--md-sys-color-on-surface)]">
          {t("networks.title")}
          <CountBadge count={networks.length} />
        </h2>

        {networks.length > 0 && (
          <SearchField value={search} onChange={setSearch} className="my-3" />
        )}

        <SocialNetworkEditor
          search={search}
          onShowQr={(next) => {
            setCard(next);
            close();
          }}
        />
        {/* Fixed to the sheet, which is moved by a transform */}
        {open && <AddNetworkFAB />}
      </SideSheet>
      {card && <LinkQR {...card} onClose={() => setCard(null)} />}
    </>
  );
}
