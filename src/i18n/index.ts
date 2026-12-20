import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { createStore } from "@/platform";
import de from "./de.json";
import en from "./en.json";
import uk from "./uk.json";

/** [code, name of the language in that language] */
export const LANGUAGES = [
  ["uk", "Українська"],
  ["en", "English"],
  ["de", "Deutsch"],
] as const;

export type Language = (typeof LANGUAGES)[number][0];

const LANGUAGE_KEY = "language";
// the same file the theme is kept in
const store = createStore("settings.json");

const isLanguage = (code: unknown): code is Language =>
  LANGUAGES.some(([known]) => known === code);

// Until the user picks one, follow the system
const system = navigator.language.slice(0, 2);

i18n.use(initReactI18next).init({
  resources: {
    de: { translation: de },
    en: { translation: en },
    uk: { translation: uk },
  },
  lng: isLanguage(system) ? system : "en",
  fallbackLng: "en",
  // React escapes text itself
  interpolation: { escapeValue: false },
});

i18n.on("languageChanged", (code) => {
  document.documentElement.lang = code;
});
document.documentElement.lang = i18n.language;

store
  .get(LANGUAGE_KEY)
  .then((saved) => {
    if (isLanguage(saved)) i18n.changeLanguage(saved);
  })
  // no Tauri store in a plain browser: keep the system language
  .catch(() => {});

export async function setLanguage(code: Language) {
  await i18n.changeLanguage(code);
  await store.set(LANGUAGE_KEY, code);
  await store.save();
}

export default i18n;
