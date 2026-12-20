import { Suspense, useState } from "react";
import NetworksSheet from "@/pages/Home/networks/NetworksSheet";
import { ThemeSelector } from "@/components/ThemeSelector";
import type { NavigationBottomBarProps } from "./types";

/** Floating rounded bar; a pill slides under the active tab */
export default function NavigationBottomBar(props: NavigationBottomBarProps) {
  const { items, activeId, onChange } = props;
  const [internalActiveTab, setInternalActiveTab] = useState(0);

  // Use activeId if provided, otherwise use internal state
  const activeTab = activeId !== undefined ? activeId : internalActiveTab;

  const handleTabClick = (index: number) => {
    setInternalActiveTab(index);
    if (onChange && items[index]) {
      onChange(items[index].id, items[index]);
    }
  };

  const ActiveScreen = items[activeTab]?.screen as any;

  return (
    <div className="app-container">
      <div className="content-container">
        {ActiveScreen ? (
          // the key replays the entrance on every tab change
          <div
            key={items[activeTab].id}
            className="h-full animate-[screen-in_400ms_cubic-bezier(0.2,0,0,1)_backwards]"
          >
            <Suspense fallback={null}>
              <ActiveScreen />
            </Suspense>
          </div>
        ) : null}
      </div>

      {/* A bar at the bottom on phones; on a big screen one header on top:
          the name on the left, the tabs in the middle, the theme on the right */}
      <nav className="shrink-0 px-2 pb-[calc(env(safe-area-inset-bottom,0px)+12px)] pt-2 lg:order-first lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-4 lg:px-6 lg:py-3">
        <div className="hidden items-center gap-3 lg:flex lg:animate-[header-in_600ms_cubic-bezier(0.2,0,0,1)_backwards]">
          <img src="/icon.svg" alt="" className="h-9 w-9 object-contain" />
          <span className="text-xl font-medium tracking-wide text-[var(--md-sys-color-on-background)]">
            QShare
          </span>
        </div>
        <div className="mx-auto max-w-md rounded-full bg-[var(--md-sys-color-surface-container-high)] p-1.5 shadow-lg lg:mx-0 lg:w-[26rem] lg:max-w-none lg:animate-[header-in_600ms_cubic-bezier(0.2,0,0,1)_120ms_backwards]">
          <div
            className="relative grid"
            style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-0 left-0 rounded-full bg-[var(--md-sys-color-primary-container)] transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1.2)]"
              style={{
                width: `${100 / items.length}%`,
                transform: `translateX(${activeTab * 100}%)`,
              }}
            />
            {items.map((item, index) => {
              const active = index === activeTab;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? "page" : undefined}
                  onClick={() => handleTabClick(index)}
                  className={`relative flex min-w-0 cursor-pointer flex-col items-center gap-0.5 rounded-full border-none bg-transparent py-2 transition-[color,scale] duration-200 lg:flex-row lg:justify-center lg:gap-2 lg:py-2.5 active:scale-95 ${
                    active
                      ? "text-[var(--md-sys-color-on-primary-container)]"
                      : "text-[var(--md-sys-color-on-surface-variant)]"
                  }`}
                >
                  <span
                    key={String(active)}
                    className={`flex ${active ? "animate-[nav-icon-in_500ms_ease-out]" : ""}`}
                  >
                    {(active ? item.iconActive : item.iconInactive) ||
                      item.icon}
                  </span>
                  <span className="max-w-full truncate text-[11px] font-medium lg:text-xs">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="hidden items-center justify-end gap-3 lg:flex lg:animate-[header-in_600ms_cubic-bezier(0.2,0,0,1)_240ms_backwards]">
          <NetworksSheet />
          <ThemeSelector />
        </div>
      </nav>
    </div>
  );
}
