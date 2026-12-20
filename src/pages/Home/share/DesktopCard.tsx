import type { CSSProperties, ComponentProps, RefObject } from "react";
import { useTranslation } from "react-i18next";
import { useTilt } from "@/hooks/useTilt";
import ContactsCard, { type CardNetwork } from "./ContactsCard";
import ProfileSection from "./ProfilePanel";

interface Props {
  ref: RefObject<HTMLDivElement | null>;
  data: string;
  networks: CardNetwork[];
  codeRef: ComponentProps<typeof ContactsCard>["codeRef"];
  /** So many networks that the photo no longer fits into one code */
  tooMany?: boolean;
  /** The full screen card is over this one */
  covered: boolean;
  coverFade: string;
  onOpen: (card: HTMLElement) => void;
}

/** The wide business card of a big screen */
export default function DesktopCard({
  ref,
  data,
  networks,
  codeRef,
  tooMany,
  covered,
  coverFade,
  onOpen,
}: Props) {
  const { t } = useTranslation();
  const tilt = useTilt(10, 12);

  return (
    <div
      ref={ref}
      className="relative animate-[bcard-drop_1.7s_both] will-change-transform [perspective:1000px]"
      // the code's half is as wide as the height allows, the profile
      // gets what is left
      style={{ "--r": "min(410px, calc(100cqh - 190px))" } as CSSProperties}
    >
      {/* Shadow on the table */}
      <div
        aria-hidden="true"
        className="absolute inset-x-8 -bottom-4 h-8 animate-[bcard-shadow_1.7s_both] rounded-[50%] bg-black/50 blur-xl"
      />
      <div className="animate-[bob_7s_ease-in-out_2.2s_infinite]">
        <div
          {...tilt}
          className="transition-transform duration-200 ease-out [transform-style:preserve-3d]"
          style={{
            transform: "rotateX(var(--rx,0deg)) rotateY(var(--ry,0deg))",
          }}
        >
          {/* One wide business card: the person on the left, the code
                    on the right, a stub with the actions along the bottom */}
          {/* the shadow is a filter on the outside: the notches are
                    cut out of the card, a box-shadow would fill them */}
          <div className="[filter:drop-shadow(0_24px_28px_rgba(0,0,0,0.45))]">
            <div
              className="glass-card ticket-cut ticket-cut-top relative flex overflow-hidden rounded-[36px] bg-(--md-sys-color-primary-container) text-(--md-sys-color-on-primary-container)"
              style={
                {
                  "--cut-y": "49px",
                  "--cut-x": "calc(100% - var(--r))",
                } as CSSProperties
              }
            >
              <div
                className="relative shrink-0 bg-[var(--md-sys-color-surface-container)] text-[var(--md-sys-color-on-surface)]"
                style={{
                  width: "min(520px, calc(100cqw - var(--r) - 200px))",
                }}
              >
                {/* out of the flow: the height comes from the QR side, a long text scrolls */}
                <div className="absolute inset-0 flex flex-col">
                  <ProfileSection />
                </div>
              </div>

              <div
                role="button"
                aria-label={t("share.openFullscreen")}
                tabIndex={0}
                onClick={(event) => onOpen(event.currentTarget)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter" && event.key !== " ") return;
                  event.preventDefault();
                  onOpen(event.currentTarget);
                }}
                className={`relative shrink-0 cursor-pointer ${coverFade} ${covered ? "opacity-0" : ""}`}
                style={{ width: "var(--r)" }}
              >
                <ContactsCard
                  data={data}
                  networks={networks}
                  tooMany={tooMany}
                  compact
                  codeRef={codeRef}
                />
              </div>

              {/* The tear line between the two halves */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 border-0 border-l-2 border-dashed border-[color-mix(in_srgb,var(--md-sys-color-on-surface)_25%,transparent)]"
                style={{ left: "calc(100% - var(--r))" }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
