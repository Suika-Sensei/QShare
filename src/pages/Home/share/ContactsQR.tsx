import { QRFullscreen } from "@/components/QRCode";
import ProfileSection from "./ProfilePanel";
import ContactsCard, { CARD_CLASS, type CardNetwork } from "./ContactsCard";

interface ContactsQRProps {
  data: string;
  networks: CardNetwork[];
  origin: DOMRect;
  onClose: () => void;
  onClosing?: () => void;
  /** Phone: the person is on the card above the code */
  profile?: boolean;
  /** So many networks that the photo no longer fits into one code */
  tooMany?: boolean;
}

/** The full screen share card with the code of all checked networks */
export default function ContactsQR({
  data,
  networks,
  origin,
  onClose,
  onClosing,
  profile = false,
  tooMany,
}: ContactsQRProps) {
  return (
    <QRFullscreen
      origin={origin}
      onClose={onClose}
      onClosing={onClosing}
      flip
      cardClassName={`${CARD_CLASS} ticket-cut [--cut-y:65px] ${profile ? "w-[min(100vw-1rem,28rem)]" : "w-[min(100vw-1rem,100vh-12rem,28rem)]"}`}
    >
      {profile && (
        <div className="relative z-10 -mx-4 -mt-4 flex max-h-[calc(100dvh-22rem)] w-[calc(100%+2rem)] flex-col bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]">
          <ProfileSection preview />
        </div>
      )}
      <ContactsCard
        data={data}
        networks={networks}
        tooMany={tooMany}
        intro
        compact={profile}
        // the code gives way to the person on short screens
        codeWidth={
          profile ? "max(160px, min(100%, 100dvh - 30rem))" : undefined
        }
      />
    </QRFullscreen>
  );
}
