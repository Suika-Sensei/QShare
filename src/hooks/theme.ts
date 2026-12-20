import { createStore, isTauri } from "@/platform";

export type ThemeId = "light" | "dark";

const store = createStore("settings.json");
const KEY = "theme";

/** The stylesheets key off a class on <body>; this is the only place that
 * writes it, so every switch (Settings, the welcome tour) agrees */
export function applyTheme(next: ThemeId, save = true) {
  document.body.classList.remove("light", "dark");
  document.body.classList.add(next);
  if (!save) return;
  store.set(KEY, next);
  store.save();
}

/**
 * The saved theme, at start-up. ThemeSelector does this as well, but only
 * once it is on screen - and the first screens (the welcome tour, the lock)
 * come before anything that holds one
 */
export function initTheme() {
  store.get<ThemeId>(KEY).then((saved) => {
    // first start: the web follows the system, the app keeps its light default
    const systemDark =
      !isTauri && matchMedia("(prefers-color-scheme: dark)").matches;
    applyTheme(saved || (systemDark ? "dark" : "light"), false);
  });
}
