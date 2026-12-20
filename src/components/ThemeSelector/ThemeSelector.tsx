import { Icon } from "material-react";
import React, { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { createStore, isTauri, type KeyValueStore } from "@/platform";
import { applyTheme } from "@/hooks/theme";
import "./ThemeSelector.css";

type ThemeSelectorProps = {
  style?: React.CSSProperties;
  className?: string;
};

const THEME_KEY = "theme";

const ThemeSelector: React.FC<ThemeSelectorProps> = ({ style, className }) => {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [isAnimating, setIsAnimating] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const storeRef = useRef<KeyValueStore | null>(null);

  // Load saved theme on mount
  useEffect(() => {
    const initTheme = async () => {
      storeRef.current = createStore("settings.json");
      const savedTheme = await storeRef.current.get<"light" | "dark">(
        THEME_KEY,
      );
      // first visit: the web follows the system, the app keeps its light default
      const systemDark =
        !isTauri && matchMedia("(prefers-color-scheme: dark)").matches;
      const initialTheme = savedTheme || (systemDark ? "dark" : "light");

      setTheme(initialTheme);
      applyTheme(initialTheme, false);
    };
    initTheme();
  }, []);

  const handleThemeChange = (newTheme: "light" | "dark") => {
    if (isAnimating) return;

    const button = buttonRef.current;
    const overlay = overlayRef.current;

    if (!button || !overlay) {
      // Fallback without animation
      setTheme(newTheme);
      applyTheme(newTheme);
      return;
    }

    setIsAnimating(true);

    // Get button position
    const rect = button.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    // Calculate maximum radius to cover entire screen
    const maxRadius = Math.sqrt(
      Math.max(x, window.innerWidth - x) ** 2 +
        Math.max(y, window.innerHeight - y) ** 2,
    );

    // Set overlay color (new theme color)
    // Temporarily apply new theme to get its colors
    const tempDiv = document.createElement("div");
    tempDiv.className = newTheme;
    tempDiv.style.position = "absolute";
    tempDiv.style.visibility = "hidden";
    document.body.appendChild(tempDiv);
    const newBgColor = getComputedStyle(tempDiv).getPropertyValue(
      "--md-sys-color-background",
    );
    document.body.removeChild(tempDiv);

    overlay.style.background = newBgColor;
    overlay.style.left = `${x}px`;
    overlay.style.top = `${y}px`;
    overlay.style.width = "0px";
    overlay.style.height = "0px";
    overlay.style.opacity = "1";
    overlay.style.transform = "translate(-50%, -50%) scale(0)";

    // Start animation
    requestAnimationFrame(() => {
      overlay.style.transition = "transform 0.6s cubic-bezier(0.4, 0, 0.2, 1)";
      overlay.style.transform = `translate(-50%, -50%) scale(1)`;
      overlay.style.width = `${maxRadius * 2}px`;
      overlay.style.height = `${maxRadius * 2}px`;
    });

    // Change theme in the middle of animation
    setTimeout(() => {
      setTheme(newTheme);
      applyTheme(newTheme);
    }, 300);

    // Hide overlay after completion
    setTimeout(() => {
      overlay.style.transition = "opacity 0.2s ease";
      overlay.style.opacity = "0";
      setTimeout(() => {
        overlay.style.transform = "translate(-50%, -50%) scale(0)";
        overlay.style.transition = "";
        setIsAnimating(false);
      }, 200);
    }, 600);
  };

  return (
    <>
      {/* Overlay for fill animation. In document.body: inside a transformed
          screen "fixed" would stop at its edges and miss the navigation */}
      {createPortal(
        <div
          ref={overlayRef}
          className="fixed rounded-full pointer-events-none z-[9999] opacity-0"
        />,
        document.body,
      )}
      <button
        type="button"
        aria-label="Theme"
        ref={buttonRef}
        style={style}
        className={`theme-selector-button flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border-none p-0 transition-transform duration-200 active:scale-[0.82] ${className || ""}`}
        onClick={() => handleThemeChange(theme === "light" ? "dark" : "light")}
      >
        <span key={theme} className="flex animate-[nav-icon-in_600ms_ease-out]">
          <Icon name={theme === "light" ? "light_mode" : "dark_mode"} />
        </span>
      </button>
    </>
  );
};

export default ThemeSelector;
