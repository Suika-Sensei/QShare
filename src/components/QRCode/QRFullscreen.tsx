import { useTranslation } from "react-i18next";
import { useBack } from "material-react";
import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface QRFullscreenProps {
  /** Where the thing that was tapped is: the animation starts and ends there */
  origin: DOMRect;
  onClose: () => void;
  /** The way back has begun: whatever was hidden under the card can fade in */
  onClosing?: () => void;
  /** The card that grows out of it */
  children: ReactNode;
  cardClassName: string;
  /** Turn around while growing */
  flip?: boolean;
}

/** A card grown over the whole window. Tap anywhere or press Escape to close */
export default function QRFullscreen({
  origin,
  onClose,
  onClosing,
  children,
  cardClassName,
  flip = false,
}: QRFullscreenProps) {
  const { t } = useTranslation();
  const backdropRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const animations = useRef<Animation[]>([]);
  const closing = useRef(false);

  useLayoutEffect(() => {
    const card = cardRef.current!;
    const backdrop = backdropRef.current!;
    const target = card.getBoundingClientRect();

    const dx = origin.x + origin.width / 2 - (target.x + target.width / 2);
    const dy = origin.y + origin.height / 2 - (target.y + target.height / 2);
    const timing: KeyframeAnimationOptions = {
      duration: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 0
        : flip
          ? 600
          : 400,
      // the flipping card swings a little past its place
      easing: flip
        ? "cubic-bezier(0.2, 0.9, 0.25, 1.12)"
        : "cubic-bezier(0.2, 0, 0, 1)",
      fill: "both",
    };

    // both ends list the same functions, so each is interpolated on its own
    const transform = (x: number, y: number, scale: number, turn: number) =>
      `perspective(1200px) translate(${x}px, ${y}px) scale(${scale}) rotateY(${turn}deg)`;

    animations.current = [
      card.animate(
        [
          {
            transform: transform(
              dx,
              dy,
              origin.width / target.width,
              flip ? -80 : 0,
            ),
          },
          { transform: transform(0, 0, 1, 0) },
        ],
        timing,
      ),
      // the card is not the same as the thing it grows out of: they cross-fade
      card.animate(
        [{ opacity: 0 }, { opacity: 1, offset: 0.35 }, { opacity: 1 }],
        { ...timing, easing: "linear" },
      ),
      // only the background fades, the card itself stays solid
      backdrop.animate(
        [
          { backgroundColor: "transparent" },
          { backgroundColor: getComputedStyle(backdrop).backgroundColor },
        ],
        timing,
      ),
    ];
    backdrop.focus();

    return () => animations.current.forEach((animation) => animation.cancel());
  }, [origin, flip]);

  const close = () => {
    if (closing.current) return;
    closing.current = true;
    onClosing?.();
    animations.current.forEach((animation) => animation.reverse());
    animations.current[0].onfinish = onClose;
  };

  useBack(true, close);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return createPortal(
    <div
      ref={backdropRef}
      role="dialog"
      data-glass="backdrop"
      aria-modal="true"
      aria-label={t("share.closeFullscreen")}
      tabIndex={-1}
      onClick={close}
      className="fixed inset-0 z-[2000] flex cursor-pointer items-center justify-center bg-(--md-sys-color-surface) outline-none"
    >
      <div ref={cardRef} className={`shrink-0 ${cardClassName}`}>
        {children}
      </div>
    </div>,
    document.body,
  );
}
