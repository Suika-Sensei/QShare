import { useSyncExternalStore } from "react";
import { createStore } from "@/platform";
import { initTheme } from "./theme";

/** Colours the app can wear. "purple" is the default one from light.css/dark.css */
export const ACCENTS = [
  { id: "purple", color: "#65558f" },
  { id: "blue", color: "#335f99" },
  { id: "teal", color: "#2f8a84" },
  { id: "green", color: "#2f8a4e" },
  { id: "orange", color: "#b8561a" },
  { id: "rose", color: "#b83a66" },
] as const;

export type AccentId = (typeof ACCENTS)[number]["id"];
/** "material": the app's own look. "glass": translucent, like the newest iOS */
export type StyleId = "material" | "glass";

export interface Appearance {
  accent: AccentId;
  style: StyleId;
}

const store = createStore("settings.json");
let appearance: Appearance = { accent: "purple", style: "material" };
const listeners = new Set<() => void>();

/** Attributes on <body> are what the stylesheets react to */
function apply() {
  const body = document.body;
  if (appearance.accent === "purple") body.removeAttribute("data-accent");
  else body.setAttribute("data-accent", appearance.accent);
  body.setAttribute("data-style", appearance.style);
}

let touched = false;
export function initAppearance() {
  initTheme();
  Promise.all([
    store.get<AccentId>("accent"),
    store.get<StyleId>("style"),
  ]).then(([accent, style]) => {
    // a change made before the file was read wins
    if (touched) return;
    if (ACCENTS.some((a) => a.id === accent)) appearance.accent = accent!;
    if (style === "glass" || style === "material") appearance.style = style;
    appearance = { ...appearance };
    apply();
    listeners.forEach((l) => l());
  });
}

export function setAppearance(change: Partial<Appearance>) {
  touched = true;
  appearance = { ...appearance, ...change };
  apply();
  listeners.forEach((l) => l());
  store.set("accent", appearance.accent);
  store.set("style", appearance.style);
  store.save();
}

export function useAppearance(): Appearance {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => appearance,
  );
}
