import { reveal } from "@/hooks/reveal";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { createPortal } from "react-dom";
import { Dialog, Icon, useBack } from "material-react";
import { SocialNetworkIcon } from "@/components/SocialNetworkIcon";
import { BrandGlyph, brandOf } from "@/components/SocialNetworkIcon/brand";
import { Button } from "@/components/ui";

interface SocialNetwork {
  name: string;
  id: string;
  value: string;
  /** Local playlist cover, shown instead of the icon */
  cover?: string;
}

interface Props {
  socialNetworks: SocialNetwork[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  /** Checks or unchecks many at once (the "select all" row) */
  onSetMany?: (ids: string[], on: boolean) => void;
}

/** How many icons fit in the bar; the rest go into the popup */
const MAX_VISIBLE = 5;

function NetworkButton({
  network,
  selected,
  onToggle,
}: {
  network: SocialNetwork;
  selected: boolean;
  onToggle: (id: string) => void;
}) {
  const isSelected = selected;
  const brand = brandOf(network.id);

  return (
    <button
      ref={reveal}
      data-reveal
      type="button"
      aria-label={network.name}
      aria-pressed={isSelected}
      title={network.name}
      onClick={() => onToggle(network.id)}
      className="relative shrink-0 cursor-pointer border-none bg-transparent p-0 transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,2)] active:scale-[0.82] active:duration-75"
    >
      <div
        className={`flex h-12 w-12 items-center justify-center rounded-full transition-opacity duration-200 ${
          isSelected ? "" : "opacity-40"
        }`}
        style={{ background: brand.fill }}
      >
        {network.cover ? (
          <img
            src={network.cover}
            alt=""
            className="h-full w-full rounded-full object-cover"
          />
        ) : (
          <BrandGlyph
            id={network.id}
            color={brand.glyph}
            stroke={brand.stroke}
          />
        )}
      </div>
      {/* A cover hides the icon, so the platform gets its own badge */}
      {network.cover && (
        <div
          className={`pointer-events-none absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-solid border-white ${
            isSelected ? "" : "opacity-60"
          }`}
          style={{ background: brand.fill }}
        >
          <SocialNetworkIcon
            networkId={network.id}
            size={18}
            primaryColor={brand.glyph}
            showBackground={false}
          />
        </div>
      )}
      {isSelected && (
        <div className="absolute -bottom-1 -right-1 flex h-5 w-5 animate-[badge-pop_250ms_cubic-bezier(0.2,0,0,1.8)] items-center justify-center rounded-full border-2 border-solid border-[var(--md-sys-color-surface-container)] bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)">
          <Icon name="check" className="text-sm" />
        </div>
      )}
    </button>
  );
}

export function MoreNetworksDialog({
  open,
  onClose,
  networks: hidden,
  selectedIds,
  onToggle,
  onSetMany,
}: {
  open: boolean;
  onClose: () => void;
  networks: SocialNetwork[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onSetMany?: (ids: string[], on: boolean) => void;
}) {
  const { t } = useTranslation();
  const chosen = hidden.filter((n) => selectedIds.has(n.id)).length;
  const all = hidden.length > 0 && chosen === hidden.length;
  useBack(open, onClose);
  // Portal + z-index keep the scrim above the navigation
  return createPortal(
    <div
      className="relative z-[2000]"
      // React events climb through a portal to the parent in the tree, and
      // the dialog sits inside a card that opens full screen when tapped
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      <Dialog
        open={open}
        onClosed={onClose}
        className="fixed inset-0 m-auto w-[min(360px,calc(100%-48px))] max-w-[min(360px,calc(100%-48px))]"
      >
        <span slot="headline" className="justify-center p-6 pb-0">
          {t("share.more")}
        </span>
        <div slot="content" className="flex flex-col gap-4 p-5">
          {onSetMany && (
            <button
              type="button"
              aria-pressed={all}
              onClick={() =>
                onSetMany(
                  hidden.map((n) => n.id),
                  !all,
                )
              }
              className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border-none bg-[var(--md-sys-color-surface-container-high)] px-4 py-3 text-left text-[var(--md-sys-color-on-surface)] transition-transform duration-150 active:scale-[0.98]"
            >
              <span
                className={`flex h-6 w-6 items-center justify-center rounded-md border-2 border-solid transition-colors duration-200 ${
                  chosen
                    ? "border-[var(--md-sys-color-primary)] bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)"
                    : "border-[var(--md-sys-color-outline)]"
                }`}
              >
                {chosen > 0 && (
                  <Icon name={all ? "check" : "remove"} size={18} />
                )}
              </span>
              <span className="flex-1 text-sm font-medium">
                {t("share.selectAll")}
              </span>
              <span className="text-xs text-[var(--md-sys-color-on-surface-variant)]">
                {chosen}/{hidden.length}
              </span>
            </button>
          )}
          <div className="grid grid-cols-4 gap-x-2 gap-y-4">
            {hidden.map((network, i) => (
              <div
                key={network.id}
                className="flex min-w-0 animate-[pop-in_300ms_cubic-bezier(0.2,0,0,1.3)_both] flex-col items-center gap-1.5"
                style={{ animationDelay: `${i * 40}ms` }}
              >
                <NetworkButton
                  network={network}
                  selected={selectedIds.has(network.id)}
                  onToggle={onToggle}
                />
                <span className="w-full truncate text-center text-xs text-[var(--md-sys-color-on-surface)]">
                  {network.name}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div slot="actions" className="px-6 pb-8 pt-4">
          <Button size="sm" className="flex-1" onClick={() => onClose()}>
            {t("common.done")}
          </Button>
        </div>
      </Dialog>
    </div>,
    document.body,
  );
}

export { NetworkButton };

export default function SocialNetworkPicker({
  socialNetworks,
  selectedIds,
  onToggle,
  onSetMany,
}: Props) {
  const { t } = useTranslation();
  const [moreOpen, setMoreOpen] = useState(false);

  const hidden = socialNetworks.slice(MAX_VISIBLE);
  const hiddenSelected = hidden.filter((n) => selectedIds.has(n.id)).length;

  return (
    <div className="mx-auto flex w-fit max-w-[calc(100%-16px)] justify-center gap-2 rounded-full bg-[var(--md-sys-color-surface-container)] p-2">
      {socialNetworks.slice(0, MAX_VISIBLE).map((network) => (
        <NetworkButton
          key={network.id}
          network={network}
          selected={selectedIds.has(network.id)}
          onToggle={onToggle}
        />
      ))}

      {hidden.length > 0 && (
        <button
          type="button"
          aria-label={t("share.more")}
          title={t("share.more")}
          onClick={() => setMoreOpen(true)}
          className="relative flex h-12 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-[var(--md-sys-color-surface-container-highest)] p-0 text-[var(--md-sys-color-on-surface)] transition-transform duration-200 active:scale-[0.82] active:duration-75"
        >
          <Icon name="more_horiz" />
          {hiddenSelected > 0 && (
            <span className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--md-sys-color-primary)] text-xs font-medium text-(--md-sys-color-on-primary)">
              {hiddenSelected}
            </span>
          )}
        </button>
      )}

      <MoreNetworksDialog
        open={moreOpen}
        onClose={() => setMoreOpen(false)}
        networks={hidden}
        selectedIds={selectedIds}
        onToggle={onToggle}
        onSetMany={onSetMany}
      />
    </div>
  );
}
