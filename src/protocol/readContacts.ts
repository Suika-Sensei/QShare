import { getNetworkById } from "@/components/SocialNetworkIcon";
import { MISSING_PART } from "./qshareProtocol";

/**
 * Відскановані дані могла скласти будь-яка людина, тому перед показом і
 * відкриттям посилань усе тут перевіряється.
 */
export interface Contact {
  id: string;
  name: string;
  value: string;
  /** Нема префікса - нема кнопки "відкрити", тільки "копіювати" */
  urlPrefix?: string;
}

// Домени, які можуть ховатися за значком конкретного сервісу.
// "name.com" - сам домен і www; ".name.com" - будь-який піддомен
const LINK_HOSTS: Record<string, string[]> = {
  spotifyplaylist: ["open.spotify.com", "spotify.link"],
  youtubeplaylist: ["youtube.com", "youtu.be", "m.youtube.com"],
  youtubemusic: ["music.youtube.com"],
  applemusic: ["music.apple.com"],
  soundcloudplaylist: ["soundcloud.com", "on.soundcloud.com"],
  deezer: ["deezer.com", "link.deezer.com", "deezer.page.link"],
  tidal: ["tidal.com", "listen.tidal.com"],
  monobank: ["send.monobank.ua"],
  zoom: [".zoom.us", "zoom.us"],
  googlemaps: ["maps.app.goo.gl", "maps.google.com", "google.com"],
  googledrive: ["drive.google.com", "docs.google.com"],
  notion: ["notion.so", ".notion.site"],
  stackoverflow: ["stackoverflow.com"],
};

// Керуючі символи та зміна напрямку тексту: ними маскують справжню адресу
const HIDDEN_CHARS =
  /[\u0000-\u001F\u007F-\u009F​-‏‪-‮⁦-⁩﻿]/g;

const clean = (text: string) => text.replace(HIDDEN_CHARS, "").trim();

function isAllowedHost(link: string, allowed: string[]): boolean {
  try {
    // URL сам розбирає хитрощі на кшталт "monobank.ua@evil.example"
    const { hostname } = new URL(`https://${link}`);
    return allowed.some((host) =>
      host.startsWith(".")
        ? hostname.endsWith(host)
        : hostname === host || hostname === `www.${host}`
    );
  } catch {
    return false;
  }
}

function readContact(entry: unknown): Contact | null {
  if (!Array.isArray(entry)) return null;
  const [rawId, rawValue, rawTitle] = entry;
  if (typeof rawId !== "string" || typeof rawValue !== "string") return null;

  const value = clean(rawValue);
  const title = typeof rawTitle === "string" ? clean(rawTitle) : "";

  let network = getNetworkById(rawId);
  if (!network) {
    // Мережа з новішої версії застосунку: показуємо, але не відкриваємо
    return { id: rawId, name: title || "Unknown network", value };
  }

  // Чуже посилання під значком сервісу показуємо як звичайний сайт
  const allowed = LINK_HOSTS[network.id];
  if (allowed && !isAllowedHost(value, allowed)) {
    network = getNetworkById("website") ?? network;
  }

  return {
    id: network.id,
    name: title || network.name,
    value,
    // Неповне значення (потрібна новіша версія) відкривати не можна
    urlPrefix: value.includes(MISSING_PART) ? undefined : network.urlPrefix,
  };
}

/** Повертає null, якщо це не список контактів */
export function readContacts(json: string): Contact[] | null {
  try {
    const data: unknown = JSON.parse(json);
    if (!Array.isArray(data)) return null;
    return data.map(readContact).filter((c): c is Contact => c !== null);
  } catch {
    return null;
  }
}
