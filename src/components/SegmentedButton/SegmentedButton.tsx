import { useState, useRef, useEffect } from "react";

interface SegmentedButtonItem {
  id: string;
  label: string;
  icon?: React.ReactNode;
}

interface SegmentedButtonProps {
  items: SegmentedButtonItem[];
  defaultActiveId?: string;
  activeId?: string;
  onChange?: (id: string) => void;
  style?: React.CSSProperties;
  className?: string;
  /** Buttons one under another */
  vertical?: boolean;
}

const SegmentedButton: React.FC<SegmentedButtonProps> = ({
  items,
  defaultActiveId,
  activeId: controlledActiveId,
  onChange,
  style,
  className,
  vertical = false,
}) => {
  const [internalActiveId, setInternalActiveId] = useState(
    defaultActiveId || items[0]?.id || "",
  );
  const [sliderStyle, setSliderStyle] = useState({
    left: 0,
    width: 0,
    top: 0,
    height: 0,
  });
  const buttonsRef = useRef<(HTMLButtonElement | null)[]>([]);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeId = controlledActiveId ?? internalActiveId;

  const handleClick = (id: string) => {
    if (!controlledActiveId) {
      setInternalActiveId(id);
    }
    onChange?.(id);
  };

  useEffect(() => {
    // offset* ignores transforms: the bar is moved and scaled by entrance
    // animations, and measuring it on screen gave a slider out of place
    const updateSlider = () => {
      const activeIndex = items.findIndex((item) => item.id === activeId);
      const activeButton = buttonsRef.current[activeIndex];
      if (!activeButton) return;
      setSliderStyle({
        left: activeButton.offsetLeft,
        width: activeButton.offsetWidth,
        top: activeButton.offsetTop,
        height: activeButton.offsetHeight,
      });
    };

    updateSlider();

    // the buttons change size while the icon opens: follow them
    const observer = new ResizeObserver(updateSlider);
    buttonsRef.current.forEach((button) => button && observer.observe(button));
    return () => observer.disconnect();
  }, [activeId, items]);

  return (
    <div
      ref={containerRef}
      className={`relative bg-[var(--md-sys-color-surface-container-high,#e0e0e0)] ${vertical ? "flex-col rounded-full shadow-lg" : "rounded-full"} p-1 inline-flex gap-0 ${className || ""}`}
      style={style}
    >
      {/* Sliding background */}
      <div
        className={`absolute bg-[var(--md-sys-color-segmented-button-selected)] rounded-full z-0 transition-[left,top,width,height] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] ${vertical ? "" : "top-1 h-[calc(100%-8px)]"}`}
        style={
          vertical
            ? {
                left: `${sliderStyle.left}px`,
                width: `${sliderStyle.width}px`,
                top: `${sliderStyle.top}px`,
                height: `${sliderStyle.height}px`,
              }
            : {
                left: `${sliderStyle.left}px`,
                width: `${sliderStyle.width}px`,
              }
        }
      />
      {items.map((item, index) => (
        <button
          key={item.id}
          ref={(el) => {
            buttonsRef.current[index] = el;
          }}
          onClick={() => handleClick(item.id)}
          className={`relative z-[1] flex items-center justify-center rounded-full ${vertical ? "flex-col px-3.5 py-6" : "py-2.5 px-4 sm:px-6"} border-none cursor-pointer text-sm font-medium bg-transparent transition-[color,gap] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] whitespace-nowrap`}
          style={{
            gap: activeId === item.id ? (vertical ? "12px" : "8px") : "0px",
            color:
              activeId === item.id
                ? "var(--md-sys-color-segmented-button-text-selected)"
                : "var(--md-sys-color-on-surface-variant)",
          }}
        >
          <div
            className={`overflow-hidden flex items-center justify-center shrink-0 transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] `}
            style={{
              [vertical ? "height" : "width"]:
                activeId === item.id ? (vertical ? "24px" : "18px") : "0px",
              ...(vertical && { width: "24px" }),
              opacity: activeId === item.id ? 1 : 0,
            }}
          >
            {item.icon}
          </div>
          {vertical ? (
            // reads from the bottom up, like the text on a book spine
            <span className="rotate-180 text-[13px] tracking-[0.16em] [writing-mode:vertical-rl]">
              {item.label}
            </span>
          ) : (
            item.label
          )}
        </button>
      ))}
    </div>
  );
};

export default SegmentedButton;
