import { useState, type HTMLAttributes, type Ref } from "react";
import { useTranslation } from "react-i18next";
import { AddNetworkFAB } from "@/components/AddNetworkFAB";
import { SocialNetworkEditor } from "@/components/SocialNetworkEditor";
import { useSocialNetworks } from "@/context";
import { CountBadge, SearchField } from "@/components/ui";

interface Props {
  ref: Ref<HTMLElement>;
  /** The page is scrolled down to this section */
  visible: boolean;
  /** Dragging handlers for the whole top panel */
  panelProps: HTMLAttributes<HTMLDivElement>;
  onGripClick: () => void;
}

/** "My Networks": the second half of the Home page */
export default function NetworksSection({
  ref,
  visible,
  panelProps,
  onGripClick,
}: Props) {
  const { t } = useTranslation();
  const { networks } = useSocialNetworks();
  const [search, setSearch] = useState("");

  return (
    <section
      ref={ref}
      aria-label={t("networks.title")}
      className="min-h-full snap-start pb-24 lg:h-full lg:min-h-0 lg:w-[28rem] lg:shrink-0 lg:overflow-y-auto lg:border-0 lg:border-l lg:border-solid lg:border-[var(--md-sys-color-outline-variant)] 2xl:w-[34rem]"
    >
      {/* The top panel drags the page: up to here, down back to sharing */}
      <div
        {...panelProps}
        data-raised={visible || undefined}
        className="networks-head sticky top-0 z-[100] cursor-grab touch-none select-none bg-[var(--md-sys-color-surface)] px-4 pb-3 pt-[env(safe-area-inset-top,0px)] lg:pt-4"
      >
        <button
          type="button"
          aria-label={t("networks.title")}
          onClick={onGripClick}
          className="flex w-full cursor-grab justify-center border-none bg-transparent py-3 text-[var(--md-sys-color-on-surface-variant)] lg:hidden"
        >
          <span className="h-1 w-10 animate-[grip-nudge_4s_ease-in-out_infinite] rounded-full bg-current opacity-50" />
        </button>
        <h2 className="m-0 flex items-center gap-2 text-[22px] font-normal text-[var(--md-sys-color-on-surface)]">
          {t("networks.title")}
          <CountBadge count={networks.length} />
        </h2>

        {networks.length > 0 && (
          <SearchField value={search} onChange={setSearch} className="mt-2" />
        )}
      </div>

      <SocialNetworkEditor search={search} />
      {/* Fixed to the window, so it must not show over the QR code */}
      {visible && <AddNetworkFAB />}
    </section>
  );
}
