import { useEffect, useState } from "react";

const readIsDark = () => document.body.classList.contains("dark");

/** Tracks the `dark` class that ThemeSelector toggles on <body>. */
export function useIsDarkTheme(): boolean {
  const [isDark, setIsDark] = useState(readIsDark);

  useEffect(() => {
    const observer = new MutationObserver(() => setIsDark(readIsDark()));
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: ["class"],
    });
    setIsDark(readIsDark());
    return () => observer.disconnect();
  }, []);

  return isDark;
}
