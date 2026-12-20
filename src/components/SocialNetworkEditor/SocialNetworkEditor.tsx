import { reveal } from "@/hooks/reveal";
import { useTranslation } from "react-i18next";
import { useNetworkName } from "@/i18n/useNetworkName";
import { Fragment, useCallback, useEffect, useRef, useState } from "react";
import { Switch } from "material-react";
import LinkQR, { type LinkQRProps } from "./LinkQR";
import NetworkCard from "./NetworkCard";
import EditNetworkDialog from "./EditNetworkDialog";
import { linkOf } from "@/protocol/linkOf";
import { getNetworkById, CATEGORIES } from "@/components/SocialNetworkIcon";
import { ConfirmDialog, EmptyState } from "@/components/ui";
import { useSocialNetworks } from "@/context";

export default function SocialNetworkEditor({
  search = "",
  onShowQr,
}: {
  search?: string;
  /** The card is shown by whoever owns the editor (a sheet that closes) */
  onShowQr?: (card: Omit<LinkQRProps, "onClose">) => void;
}) {
  const {
    networks,
    toggleNetwork,
    setEnabled,
    togglePin,
    removeNetwork,
    pendingEditId,
    clearPendingEdit,
  } = useSocialNetworks();
  const { t } = useTranslation();
  const networkName = useNetworkName();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [linkQr, setLinkQr] = useState<{
    networkId: string;
    cover?: string;
    url: string;
    title: string;
    origin: DOMRect;
  } | null>(null);

  // what the stable callbacks read instead of closing over the list
  const networksRef = useRef(networks);
  networksRef.current = networks;

  // The network that was pinned a moment ago, to celebrate it
  const [sparkId, setSparkId] = useState<string | null>(null);
  useEffect(() => {
    if (!sparkId) return;
    const timer = setTimeout(() => setSparkId(null), 700);
    return () => clearTimeout(timer);
  }, [sparkId]);

  // a network that was just added opens its dialog at once
  useEffect(() => {
    if (!pendingEditId) return;
    setEditingId(pendingEditId);
    clearPendingEdit();
  }, [pendingEditId, clearPendingEdit]);

  // Every card is memoised, so its handlers must stay the same between
  // renders: they take the network's id instead of closing over it
  const showQr = useCallback(
    (id: string, tile: HTMLElement) => {
    const userNetwork = networksRef.current.find((n) => n.id === id);
    const config = userNetwork && getNetworkById(userNetwork.id);
    if (!config) return;

    const url = linkOf(userNetwork.id, userNetwork.value);
    // nothing to show yet
    if (!url) return setEditingId(userNetwork.id);

    (onShowQr ?? setLinkQr)({
      networkId: userNetwork.id,
      cover: userNetwork.cover,
      url,
      title: userNetwork.title || networkName(config),
      origin: tile.getBoundingClientRect(),
    });
    },
    [onShowQr, networkName],
  );

  const pin = useCallback(
    (id: string) => {
      setSparkId(
        networksRef.current.find((n) => n.id === id)?.pinned ? null : id,
      );
      togglePin(id);
    },
    [togglePin],
  );

  const deleteNetwork = deleteConfirmId
    ? getNetworkById(deleteConfirmId)
    : null;

  if (networks.length === 0) {
    return (
      <EmptyState compact className="px-6 py-10" icon="add_circle" title={t("networks.empty")} />
    );
  }

  // Found by name (original or translated), own title or the value itself
  const query = search.trim().toLowerCase();
  const shown = networks.filter((userNetwork) => {
    const config = getNetworkById(userNetwork.id);
    if (!config) return false;
    return [
      config.name,
      networkName(config),
      userNetwork.title,
      userNetwork.value,
    ].some((text) => text?.toLowerCase().includes(query));
  });

  // the button acts on what is on screen, so a search narrows it down.
  // Shop cards are never in a code, so they are not what it counts
  const switchable = shown.filter((n) => !getNetworkById(n.id)?.pinOnly);
  const allOn = switchable.every((n) => n.enabled);

  return (
    <div className="grid grid-cols-2 gap-3 px-3 sm:grid-cols-3 2xl:grid-cols-4">
      {switchable.length > 0 && (
        <label className="col-span-full flex cursor-pointer items-center justify-between gap-3 rounded-full bg-[var(--md-sys-color-surface-container-high)] py-2 pl-4 pr-3 text-sm font-medium text-[var(--md-sys-color-on-surface)]">
          {t(allOn ? "networks.disableAll" : "networks.enableAll")}
          <Switch
            selected={allOn}
            onChange={() =>
              setEnabled(
                switchable.map((n) => n.id),
                !allOn,
              )
            }
          />
        </label>
      )}
      {[["pinned"] as const, ...CATEGORIES].map(([category]) => {
        // pinned ones are taken out of their categories and shown first
        const inCategory = shown.filter((n) =>
          category === "pinned"
            ? n.pinned
            : !n.pinned && getNetworkById(n.id)?.category === category,
        );
        if (inCategory.length === 0) return null;
        const canSwitch = inCategory.filter((n) => !getNetworkById(n.id)?.pinOnly);

        return (
          <Fragment key={category}>
            <div
              ref={reveal}
              data-reveal
              className="col-span-full mt-1 flex items-center justify-between gap-3 pl-1 pr-3"
            >
              <h3 className="m-0 text-sm font-medium text-[var(--md-sys-color-on-surface-variant)]">
                {t(
                  category === "pinned"
                    ? "networks.pinned"
                    : `categories.${category}`,
                )}
                <span className="ml-1.5 opacity-50">{inCategory.length}</span>
              </h3>
              {canSwitch.length > 0 && (
                <Switch
                  aria-label={t(
                    category === "pinned"
                      ? "networks.pinned"
                      : `categories.${category}`,
                  )}
                  selected={canSwitch.every((n) => n.enabled)}
                  onChange={() =>
                    setEnabled(
                      canSwitch.map((n) => n.id),
                      !canSwitch.every((n) => n.enabled),
                    )
                  }
                />
              )}
            </div>
            {inCategory.map((userNetwork) => (
              <NetworkCard
                key={userNetwork.id}
                network={userNetwork}
                sparks={sparkId === userNetwork.id}
                onShowQr={showQr}
                onTogglePin={pin}
                onToggle={toggleNetwork}
                onEdit={setEditingId}
                onDelete={setDeleteConfirmId}
              />
            ))}
          </Fragment>
        );
      })}

      {shown.length === 0 && (
        <p className="col-span-full m-0 py-8 text-center text-[var(--md-sys-color-on-surface-variant)]">
          {t("networks.noneFound")}
        </p>
      )}

      {linkQr && <LinkQR {...linkQr} onClose={() => setLinkQr(null)} />}

      <EditNetworkDialog
        networkId={editingId}
        onClose={() => setEditingId(null)}
      />

      <ConfirmDialog
        open={!!deleteConfirmId}
        title={t("editor.deleteTitle", {
          name: deleteNetwork ? networkName(deleteNetwork) : "",
        })}
        text={t("editor.deleteText")}
        confirm={t("common.delete")}
        onConfirm={() => {
          if (deleteConfirmId) removeNetwork(deleteConfirmId);
          setDeleteConfirmId(null);
        }}
        onCancel={() => setDeleteConfirmId(null)}
      />
    </div>
  );
}
