import { useCallback, useEffect, useRef, useState, type TouchEvent } from "react";
import { useTranslation } from "react-i18next";
import { Icon, useBack } from "material-react";
import { Button } from "@/components/ui";
import { completeOnboarding } from "@/hooks/useOnboarding";
import { SLIDES, type OnboardingSlide } from "./slides";
import { GateContext } from "./gate";

/** How long a slide takes to hand over to the next one */
const SWAP = 440;

const RISE =
  "animate-[onboarding-rise_480ms_cubic-bezier(0.2,0,0,1.2)_backwards]";

/** One step: a picture, a couple of lines, and sometimes a setting to make.
 * Every part arrives just after the one above it */
function Slide({
  slide,
  index,
  report,
  anim,
  leaving,
}: {
  slide: OnboardingSlide;
  /** Its place in SLIDES: the slide leaving and the one arriving are both
   * on screen for a moment, and each answers only for itself */
  index: number;
  report: (index: number, blocked: boolean) => void;
  /** Written out here: Tailwind cannot build a class name at runtime */
  anim?: string;
  leaving?: boolean;
}) {
  const { t } = useTranslation();
  const { Art, Control } = slide;
  const tell = useCallback(
    (blocked: boolean) => report(index, blocked),
    [report, index],
  );
  return (
    <GateContext value={tell}>
    <div
      aria-hidden={leaving}
      inert={leaving}
      style={{ animation: anim }}
      className="col-start-1 row-start-1 flex flex-col items-center justify-center gap-5"
    >
      {/* the plain slides give their picture a band of the same height, so
          nothing jumps as they follow one another; the slides that also
          carry a setting keep theirs smaller to leave room for it */}
      {Art && (
        <div
          className={`flex items-center justify-center ${RISE} ${
            Control ? "min-h-[140px]" : "h-[200px]"
          }`}
        >
          <Art />
        </div>
      )}
      <div className="flex flex-col items-center gap-2 text-center">
        <h2
          className={`m-0 text-[26px] font-medium leading-tight text-[var(--md-sys-color-on-background)] ${RISE}`}
          style={{ animationDelay: "70ms" }}
        >
          {t(`onboarding.${slide.id}.title`)}
        </h2>
      </div>
      {Control && (
        <div
          className={`flex w-full flex-col items-center ${RISE}`}
          style={{ animationDelay: "190ms" }}
        >
          <Control />
        </div>
      )}
    </div>
    </GateContext>
  );
}

/** Shown once, the first time the app is opened: what QShare is, where
 * everything lives, and a chance to set the language, the look and a PIN
 * right away instead of hunting for them in Settings later */
export default function Onboarding() {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  // the slide on its way out, kept for as long as it takes to leave
  const [prev, setPrev] = useState<{ index: number; dir: 1 | -1 } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // which slides are not finished yet, by their place in SLIDES; see gate.ts
  const [holding, setHolding] = useState<Record<number, boolean>>({});
  const blocked = !!holding[index];
  const last = index === SLIDES.length - 1;

  useEffect(() => () => clearTimeout(timer.current), []);

  const go = (next: number) => {
    if (next < 0 || next >= SLIDES.length || next === index) return;
    // going back is always allowed; going on is not, until the slide is done
    if (next > index && blocked) return;
    setPrev({ index, dir: next > index ? 1 : -1 });
    setIndex(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setPrev(null), SWAP);
  };

  // back steps through the slides; from the first one it closes the welcome
  useBack(true, () => (index === 0 ? completeOnboarding() : go(index - 1)));

  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (event: TouchEvent<HTMLElement>) => {
    const { clientX: x, clientY: y } = event.touches[0];
    touch.current = { x, y };
  };
  const onTouchEnd = (event: TouchEvent<HTMLElement>) => {
    const start = touch.current;
    touch.current = null;
    if (!start) return;
    const dx = event.changedTouches[0].clientX - start.x;
    const dy = event.changedTouches[0].clientY - start.y;
    // a sideways move only, and a clear one: the settings on some slides
    // have their own things to drag
    if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    go(index + (dx < 0 ? 1 : -1));
  };

  // the slide leaving and the one arriving travel the same way, so it reads
  // as a camera moving across to the next place rather than a cross-fade
  const exitAnim = prev
    ? `onboarding-exit-to-${prev.dir === 1 ? "left" : "right"} ${SWAP}ms cubic-bezier(0.4,0,0.2,1) forwards`
    : undefined;
  const enterAnim = prev
    ? `onboarding-enter-from-${prev.dir === 1 ? "right" : "left"} ${SWAP}ms cubic-bezier(0.2,0,0,1.15) backwards`
    : undefined;

  // stable, so a slide's effect does not re-run on every render here
  const report = useCallback(
    (slide: number, value: boolean) =>
      setHolding((held) =>
        !!held[slide] === value ? held : { ...held, [slide]: value },
      ),
    [],
  );

  return (
    <div className="fixed inset-0 z-[3000] flex flex-col overflow-hidden bg-[var(--md-sys-color-background)]">
      {/* the same soft drifting light as the Home screen, so this feels like
          part of the app and not a tutorial bolted onto it */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <div className="absolute -left-28 top-6 h-96 w-96 animate-[blob-drift_14s_ease-in-out_infinite] rounded-full bg-(--md-sys-color-primary) opacity-[0.16] blur-3xl" />
        <div className="absolute -right-24 bottom-0 h-[26rem] w-[26rem] animate-[blob-drift_18s_ease-in-out_-6s_infinite] rounded-full bg-(--md-sys-color-tertiary) opacity-[0.14] blur-3xl" />
      </div>

      {/* kept in the layout on the last slide, so nothing jumps */}
      <div className="relative flex justify-end px-3 pt-[calc(env(safe-area-inset-top,0px)+10px)]">
        <button
          type="button"
          onClick={completeOnboarding}
          inert={last || blocked}
          className={`flex cursor-pointer items-center gap-1 rounded-full border-none bg-transparent px-3 py-2 text-sm font-medium text-[var(--md-sys-color-on-surface-variant)] transition-opacity duration-300 ${
            last || blocked ? "opacity-0" : "opacity-100"
          }`}
        >
          {t("onboarding.skip")}
          <Icon name="chevron_right" size={18} />
        </button>
      </div>

      <div
        className="relative min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-6"
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      >
        <div className="mx-auto grid min-h-full max-w-xs grid-cols-1 content-center py-4">
          {prev && (
            <Slide
              key={`out-${prev.index}`}
              leaving
              index={prev.index}
              report={report}
              slide={SLIDES[prev.index]}
              anim={exitAnim}
            />
          )}
          <Slide
            key={`in-${index}`}
            index={index}
            report={report}
            slide={SLIDES[index]}
            anim={enterAnim}
          />
        </div>
      </div>

      <div className="relative flex flex-col items-center gap-5 px-6 pb-[calc(env(safe-area-inset-bottom,0px)+22px)] pt-2">
        <div className="flex items-center gap-2">
          {SLIDES.map((item, i) => (
            <button
              key={item.id}
              type="button"
              aria-label={t(`onboarding.${item.id}.title`)}
              aria-current={i === index}
              onClick={() => go(i)}
              disabled={blocked && i > index}
              className={`h-2 cursor-pointer rounded-full border-none p-0 transition-all duration-300 ease-[cubic-bezier(0.2,0,0,1.4)] ${
                i === index
                  ? "w-7 bg-[var(--md-sys-color-primary)]"
                  : "w-2 bg-[var(--md-sys-color-surface-container-highest)] hover:opacity-70"
              }`}
            />
          ))}
        </div>
        <Button
          className="w-full max-w-xs"
          icon={last ? "arrow_forward" : undefined}
          disabled={blocked}
          onClick={() => (last ? completeOnboarding() : go(index + 1))}
        >
          <span
            key={last ? "start" : "next"}
            className="animate-[pop-in_320ms_cubic-bezier(0.2,0,0,1.3)]"
          >
            {last ? t("onboarding.start") : t("common.next")}
          </span>
        </Button>
      </div>
    </div>
  );
}
