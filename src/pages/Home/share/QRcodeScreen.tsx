import { useBack } from "material-react";

import { useNetworkName } from "@/i18n/useNetworkName";
import { useState, useMemo, useEffect, useRef } from "react";
import { getNetworkById } from "@/components/SocialNetworkIcon";
import ContactsQR from "./ContactsQR";
import { useMD3Colors } from "@/theme/colors";
import { NfcCard, type ShareMode } from "@/components/NfcCard";
import { ThemeSelector } from "@/components/ThemeSelector";
import { useSocialNetworks } from "@/context";
import {
  encodeShare,
  encodeShareWithPictures,
} from "@/protocol/qshareProtocol";
import { SHARE_ORIGIN } from "@/protocol/shareOrigin";
import { shareEntries } from "@/protocol/shareEntries";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import { useProfile } from "@/hooks/useProfile";
import { useSharePictures } from "@/hooks/useSharePictures";
import { ProfileSwitcher } from "@/components/ProfileSwitcher";
import ScanHistory from "../scan/ScanHistory";
import PhoneCard from "./PhoneCard";
import DesktopCard from "./DesktopCard";
import { useProfileSwipe } from "./useProfileSwipe";

export default function QRcodeScreen({
  onCardWidth,
  onOpenNetworks,
}: {
  /** Tells the page how wide the wide card is, to put the switch beside it */
  onCardWidth?: (width: number) => void;
  /** Scrolls down to "My Networks": offered while nothing is switched on */
  onOpenNetworks?: () => void;
}) {
  const Color = useMD3Colors();
  const isDesktop = useIsDesktop();
  const cardBox = useRef<HTMLDivElement>(null);
  const networkName = useNetworkName();
  const { networks: userNetworks } = useSocialNetworks();

  const enabledNetworks = useMemo(() => {
    // pinned first; sort() keeps the order of the rest
    const ordered = [...userNetworks].sort(
      (a, b) => Number(!!b.pinned) - Number(!!a.pinned),
    );
    return ordered.flatMap((userData) => {
      const network = getNetworkById(userData.id);
      if (!network || !userData.enabled) return [];
      return {
        id: userData.id,
        name: userData.title || networkName(network),
        title: userData.title,
        cover: userData.cover,
        value: userData.value || network.defaultValue || "",
      };
    });
  }, [userNetworks, networkName]);

  const profile = useProfile();

  const pictures = useSharePictures(profile.photo, profile.banner);

  // everything that is switched on is in the code
  const selectedNetworks = enabledNetworks;

  const qrData = useMemo(
    () =>
      encodeShareWithPictures(
        shareEntries(userNetworks),
        SHARE_ORIGIN,
        profile,
        pictures,
      ),
    [userNetworks, profile, pictures],
  );

  // The photo is never dropped quietly: a list so long that it pushes the
  // picture out is treated as "too many networks", same as one that does
  // not fit into a code at all
  const picturesLost = useMemo(() => {
    if (!pictures.some((set) => set.photo || set.banner)) return false;
    return (
      qrData === encodeShare(shareEntries(userNetworks), SHARE_ORIGIN, profile)
    );
  }, [qrData, userNetworks, profile, pictures]);

  // Scale QR code size based on data amount (max +100px for 6+ items)
  // an empty card holds a message, so it starts at the size a card with a
  // handful of networks has instead of the smallest one
  const qrSize =
    selectedNetworks.length === 0
      ? 300
      : 200 + Math.min((selectedNetworks.length - 1) * 15, 100);

  useEffect(() => {
    const box = cardBox.current;
    if (!isDesktop || !box || !onCardWidth) return;
    const observer = new ResizeObserver(([entry]) =>
      onCardWidth(entry.contentRect.width),
    );
    observer.observe(box);
    return () => observer.disconnect();
  }, [isDesktop, onCardWidth, qrData]);

  // A little bounce whenever the code in the card changes
  const codeRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    codeRef.current?.animate(
      [{ opacity: 0.2, transform: "scale(0.86) rotate(-4deg)" }, {}],
      { duration: 450, easing: "cubic-bezier(0.2, 0, 0, 1.4)" },
    );
  }, [qrData]);

  // The card flips to the NFC / Bluetooth side. The icon is kept after
  // flipping back, so it doesn't vanish in the middle of the animation
  const [flipped, setFlipped] = useState(false);
  const [shareMode, setShareMode] = useState<ShareMode>("contactless");

  useBack(flipped, () => setFlipped(false));

  const handleShareMode = (mode: ShareMode) => {
    setFlipped(!(flipped && mode === shareMode));
    setShareMode(mode);
  };

  // Set while the code is shown full screen: the place it has grown from
  const [zoomOrigin, setZoomOrigin] = useState<DOMRect | null>(null);
  // the way back: the card underneath fades in while the big one fades out
  const [zoomClosing, setZoomClosing] = useState(false);
  const covered = zoomOrigin !== null && !zoomClosing;
  const coverFade = covered
    ? "transition-opacity duration-150"
    : "transition-opacity delay-[250ms] duration-300";
  const openFullscreen = (card: HTMLElement) =>
    setZoomOrigin(card.getBoundingClientRect());

  const swipeCard = useRef<HTMLDivElement>(null);
  useProfileSwipe(swipeCard, !isDesktop, qrData);

  return (
    <div className="relative flex h-full flex-col items-center gap-3 overflow-y-auto pb-1 pt-[clamp(0.75rem,6vh,6em)]">
      {/* Everything scanned so far */}
      <div className="absolute right-4 top-[calc(env(safe-area-inset-top,0px)+12px)] z-20 animate-[slide-in-right_500ms_cubic-bezier(0.2,0,0,1.2)_250ms_backwards]">
        <ScanHistory />
      </div>

      <div className="w-full max-w-md shrink-0">
        {/* NFC and Bluetooth on top. overflow-hidden keeps the spreading
          waves from causing a scrollbar */}
        {!isDesktop && (
          <div className="flex w-full shrink-0 justify-center overflow-hidden py-1">
            <NfcCard
              active={flipped ? shareMode : null}
              onSelect={handleShareMode}
            />
          </div>
        )}

        {isDesktop && (
          <div className="mt-1.5">
            <ProfileSwitcher />
          </div>
        )}
      </div>

      {/* The QR card takes whatever space is left and stays square */}
      <div className="relative flex min-h-[180px] w-full flex-1 items-center justify-center [container-type:size]">
        {qrData && Color.primary && Color.background && !isDesktop && (
          <PhoneCard
            ref={swipeCard}
            data={qrData}
            count={selectedNetworks.length}
            size={qrSize + 40}
            codeRef={codeRef}
            flipped={flipped}
            mode={shareMode}
            onFlipBack={() => setFlipped(false)}
            covered={covered}
            coverFade={coverFade}
            onOpen={openFullscreen}
            empty={enabledNetworks.length === 0}
            tooMany={picturesLost}
            onOpenNetworks={onOpenNetworks}
          />
        )}
        {qrData && isDesktop && (
          <DesktopCard
            ref={cardBox}
            data={qrData}
            networks={selectedNetworks}
            tooMany={picturesLost}
            codeRef={codeRef}
            covered={covered}
            coverFade={coverFade}
            onOpen={openFullscreen}
          />
        )}
      </div>

      {zoomOrigin && (
        <ContactsQR
          profile={!isDesktop}
          data={qrData}
          networks={selectedNetworks}
          tooMany={picturesLost}
          origin={zoomOrigin}
          onClosing={() => setZoomClosing(true)}
          onClose={() => {
            setZoomOrigin(null);
            setZoomClosing(false);
          }}
        />
      )}

      {/* The theme in the left corner */}
      {!isDesktop && (
        <div className="w-full shrink-0 animate-[slide-in-left_500ms_cubic-bezier(0.2,0,0,1.2)_250ms_backwards] pl-8">
          <ThemeSelector />
        </div>
      )}
    </div>
  );
}
