import { useTranslation } from "react-i18next";
import { useIsDesktop } from "@/hooks/useIsDesktop";
import {
  useEffect,
  useRef,
  useState,
  type PointerEvent,
  type TouchEvent,
} from "react";
import SegmentedButton from "@/components/SegmentedButton/SegmentedButton";
import { HOME_TAB_EVENT, takePendingHomeTab } from "@/hooks/navigate";
import { Icon, useBack } from "material-react";
import QRcodeScreen from "./share/QRcodeScreen";
import ScanScreen from "./scan/ScanScreen";
import PinnedScreen from "./pinned/PinnedScreen";
import NetworksSection from "./networks/NetworksSection";

const tabItems = [
  { id: "pinned", label: "home.pinned", icon: <Icon name="push_pin" filled /> },
  { id: "qrcode", label: "home.share", icon: <Icon name="share" filled /> },
  {
    id: "scan",
    label: "home.scan",
    icon: <Icon name="qr_code_scanner" filled />,
  },
];

/** A shorter pointer move is a tap, not a drag */
const DRAG_SLOP = 6;
/** How far the panel has to be pulled to change the page, px */
const PULL_THRESHOLD = 60;

export default function Home() {
  const { t } = useTranslation();
  const isDesktop = useIsDesktop();
  const [activeTab, setActiveTab] = useState("qrcode");
  const tabIndex = tabItems.findIndex((item) => item.id === activeTab);
  const [isAnimating, setIsAnimating] = useState(false);
  // Width of the wide card on a big screen: the switch stands beside it
  const [cardWidth, setCardWidth] = useState(760);
  // True once the page is scrolled down to "My Networks"
  const [atNetworks, setAtNetworks] = useState(false);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    scrollTop: number;
    moved: boolean;
  } | null>(null);

  // back leads to the Share screen
  useBack(activeTab !== "qrcode", () => setActiveTab("qrcode"));

  // the tile and the launcher shortcuts open a tab of their own; one asked
  // for before this screen existed is waiting to be taken
  useEffect(() => {
    const open = (id: string | null) => {
      if (id && tabItems.some((item) => item.id === id)) setActiveTab(id);
    };
    open(takePendingHomeTab());
    const onEvent = (event: Event) => {
      takePendingHomeTab();
      open((event as CustomEvent<string>).detail);
    };
    window.addEventListener(HOME_TAB_EVENT, onEvent);
    return () => window.removeEventListener(HOME_TAB_EVENT, onEvent);
  }, []);

  const handleTabChange = (newTab: string) => {
    if (newTab === activeTab || isAnimating) return;

    setIsAnimating(true);
    setActiveTab(newTab);

    // Reset animation state after transition
    setTimeout(() => {
      setIsAnimating(false);
    }, 400);
  };

  // Swipe sideways on a phone: right shows the page on the left, and so on
  const touch = useRef<{ x: number; y: number; ok: boolean } | null>(null);
  const swipe = {
    onTouchStart: (event: TouchEvent<HTMLElement>) => {
      const { clientX: x, clientY: y } = event.touches[0];
      // rows that scroll sideways (the profile chips) keep their swipes
      let el = event.target as HTMLElement | null;
      let scrolls = false;
      // touches in sheets and dialogs climb here through React portals
      if (!event.currentTarget.contains(el)) {
        touch.current = null;
        return;
      }
      while (el && el !== event.currentTarget) {
        if (
          el.scrollWidth > el.clientWidth + 1 &&
          /auto|scroll/.test(getComputedStyle(el).overflowX)
        ) {
          scrolls = true;
          break;
        }
        el = el.parentElement;
      }
      touch.current = { x, y, ok: !isDesktop && !scrolls };
    },
    onTouchEnd: (event: TouchEvent<HTMLElement>) => {
      const start = touch.current;
      touch.current = null;
      if (!start?.ok) return;
      const dx = event.changedTouches[0].clientX - start.x;
      const dy = event.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
      const next = tabItems[tabIndex + (dx < 0 ? 1 : -1)];
      if (next) handleTabChange(next.id);
    },
  };

  const scrollToNetworks = (show: boolean) => {
    scrollerRef.current!.scrollTo({
      top: show ? sectionRef.current!.offsetTop : 0,
      behavior: "smooth",
    });
  };

  useBack(atNetworks && !isDesktop, () => scrollToNetworks(false));

  const endDrag = () => {
    drag.current = null;
    scrollerRef.current!.style.scrollSnapType = "";
  };

  // The top panel of "My Networks" drags the page both ways. Touch screens can
  // also swipe anywhere else; this is what makes it work with a mouse
  const panelProps = {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      drag.current = {
        x: event.clientX,
        y: event.clientY,
        scrollTop: scrollerRef.current!.scrollTop,
        moved: false,
      };
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const start = drag.current;
      if (!start) return;
      const up = start.y - event.clientY;

      if (!start.moved) {
        const across = Math.abs(event.clientX - start.x);
        // sideways moves are left for selecting text in the search field
        if (Math.abs(up) < DRAG_SLOP || Math.abs(up) < across) return;
        start.moved = true;
        // captured only now, so that a tap still reaches the search field
        event.currentTarget.setPointerCapture(event.pointerId);
        // snapping would fight against the finger
        scrollerRef.current!.style.scrollSnapType = "none";
      }
      scrollerRef.current!.scrollTop = start.scrollTop + up;
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const start = drag.current;
      if (!start) return;
      endDrag();
      if (!start.moved) return;

      const up = start.y - event.clientY;
      // a short pull goes back to the page it started from
      if (Math.abs(up) > PULL_THRESHOLD) scrollToNetworks(up > 0);
      else
        scrollToNetworks(start.scrollTop > sectionRef.current!.offsetTop / 2);
    },
    onPointerCancel: endDrag,
  };

  return (
    <div
      ref={scrollerRef}
      onScroll={(event) => {
        setAtNetworks(
          event.currentTarget.scrollTop > sectionRef.current!.offsetTop / 2,
        );
      }}
      className="relative h-full snap-y snap-proximity overflow-y-auto overflow-x-hidden lg:flex lg:snap-none lg:overflow-hidden"
    >
      {/* First page: sharing and scanning. It is 28px short, so the grip of
          the next one is seen above the navigation */}
      <div className="flex h-[calc(100%-28px-env(safe-area-inset-top,0px))] snap-start flex-col overflow-hidden lg:relative lg:h-full lg:min-w-0 lg:flex-1">
        {/* Soft light drifting behind everything, big screens only */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 hidden overflow-hidden lg:block"
        >
          <div className="absolute -left-24 top-1/4 h-96 w-96 animate-[blob-drift_14s_ease-in-out_infinite] rounded-full bg-(--md-sys-color-primary) opacity-[0.12] blur-3xl" />
          <div className="absolute -right-20 bottom-0 h-[26rem] w-[26rem] animate-[blob-drift_18s_ease-in-out_-6s_infinite] rounded-full bg-(--md-sys-color-tertiary) opacity-[0.1] blur-3xl" />
        </div>

        {/* Screen content with slide animation */}
        {/* Sideways on a phone; on a big screen the switch stands upright, so
            the screens slide the same way: from the bottom up */}
        <div className="relative min-h-0 flex-1 overflow-hidden">
          <div
            className={`flex transition-transform duration-[400ms] ease-[cubic-bezier(0.4,0,0.2,1)] ${
              isDesktop ? "h-[300%] w-full flex-col" : "h-full w-[300%]"
            }`}
            style={{
              // each page is a third of the track
              transform: `translate${isDesktop ? "Y" : "X"}(-${(100 / 3) * tabIndex}%)`,
            }}
            {...swipe}
          >
            <div
              inert={activeTab !== "pinned"}
              className={`shrink-0 ${isDesktop ? "h-1/3 w-full" : "h-full w-1/3"}`}
            >
              <PinnedScreen />
            </div>
            <div
              inert={activeTab !== "qrcode"}
              className={`shrink-0 ${isDesktop ? "h-1/3 w-full" : "h-full w-1/3"}`}
            >
              <QRcodeScreen
                onCardWidth={setCardWidth}
                onOpenNetworks={
                  isDesktop ? undefined : () => scrollToNetworks(true)
                }
              />
            </div>
            <div
              inert={activeTab !== "scan"}
              className={`shrink-0 ${isDesktop ? "h-1/3 w-full" : "h-full w-1/3"}`}
            >
              {/* the camera is off while the networks are on screen */}
              <ScanScreen isActive={activeTab === "scan" && !atNetworks} />
            </div>
          </div>
        </div>

        {/* Tab switch: in the layout flow on a phone, so it never covers the
            screens; beside the card, turned upright, on a big screen */}
        <div
          className="flex shrink-0 justify-center pt-2 lg:absolute lg:top-1/2 lg:-translate-y-1/2 lg:animate-[slide-in-right_700ms_cubic-bezier(0.2,0,0,1.15)_1000ms_backwards] lg:pt-0"
          style={
            isDesktop
              ? { left: `calc(50% + ${cardWidth / 2 + 28}px)` }
              : undefined
          }
        >
          <SegmentedButton
            vertical={isDesktop}
            // the slider measures the buttons, so a new language needs a remount
            key={t("home.share")}
            items={tabItems.map((item) => ({ ...item, label: t(item.label) }))}
            activeId={activeTab}
            onChange={handleTabChange}
          />
        </div>
      </div>

      {/* on a big screen they are in the header, in a bottom sheet */}
      {!isDesktop && (
        <NetworksSection
          ref={sectionRef}
          visible={atNetworks}
          panelProps={panelProps}
          onGripClick={() => scrollToNetworks(!atNetworks)}
        />
      )}
    </div>
  );
}
