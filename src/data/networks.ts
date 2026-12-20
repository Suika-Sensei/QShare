import bundled from "./socialNetworks.json";
import { SHARE_ORIGIN } from "@/protocol/shareOrigin";
import type { NetworkConfig } from "@/components/SocialNetworkIcon";

/**
 * The list of social networks is data, not code: it is read at start and can
 * be replaced without building the app anew. The website serves it at
 * /networks.json, the phone carries its own copy and takes a newer one
 * whenever it has the internet. `revision` in the file decides which copy
 * wins, so raise it with every change
 */
export interface Catalogue {
  revision: number;
  networks: NetworkConfig[];
}

/** Where a newer list is looked for; empty on the phone without a site */
const CATALOGUE_URL =
  import.meta.env?.VITE_CATALOGUE_URL ||
  (globalThis.location?.origin && !SHARE_ORIGIN
    ? "/networks.json"
    : SHARE_ORIGIN && `${SHARE_ORIGIN.replace(/\/+$/, "")}/networks.json`) ||
  "";

// loaded when it is first needed: the list is also read where there is no
// browser (the protocol tests), and @/platform asks for a window at once
const saving = async () => {
  const { createStore } = await import("@/platform");
  return createStore("networks.json");
};
const BUNDLED = bundled as Catalogue;
let catalogue: Catalogue = BUNDLED;

/** The networks in use right now */
export const networks = (): NetworkConfig[] => catalogue.networks;
export const catalogueRevision = (): number => catalogue.revision;

const CATEGORIES = new Set([
  "contacts",
  "messengers",
  "social",
  "video",
  "music",
  "gaming",
  "work",
  "learning",
  "shops",
  "payments",
  "crypto",
  "utility",
]);
/** A link must open a page or an app, never run anything */
const SAFE_PREFIX = /^(https?:\/\/|mailto:|tel:|[a-z][a-z0-9+.-]*:\/\/)/i;
const CODE_KINDS = new Set(["qr", "auto", "ean13", "ean8", "code128"]);
/** Drawing only: everything else in a motif or an icon is thrown away */
const SAFE_TAGS =
  /^(g|path|circle|ellipse|rect|line|polyline|polygon|defs|clipPath|linearGradient|radialGradient|stop|use)$/i;

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);

/**
 * A motif is put into the page as markup, so a list from somewhere else must
 * not bring a script with it: unknown tags and every "on..." or "...:" style
 * attribute are dropped
 */
export function cleanMarkup(markup: string): string {
  return markup.replace(/<\/?([a-zA-Z0-9]+)((?:[^>"']|"[^"]*"|'[^']*')*)>/g,
    (tag, name: string, attrs: string) => {
      if (!SAFE_TAGS.test(name)) return "";
      if (tag.startsWith("</")) return `</${name}>`;
      const kept = attrs.replace(
        /([a-zA-Z0-9:-]+)\s*=\s*("[^"]*"|'[^']*')/g,
        (whole, key: string, value: string) =>
          /^on/i.test(key) ||
          key.toLowerCase() === "href" ||
          /(javascript|data)\s*:/i.test(value)
            ? ""
            : whole,
      );
      return `<${name}${kept}>`;
    },
  );
}

/** Keeps the networks a list got right, throws the broken ones away */
function clean(value: unknown): Catalogue | null {
  if (!isObject(value) || typeof value.revision !== "number") return null;
  if (!Array.isArray(value.networks)) return null;
  const seen = new Set<string>();
  const networks = value.networks.filter((network): network is NetworkConfig => {
    if (!isObject(network)) return false;
    const { id, name, category, iconType, urlPrefix } = network;
    if (typeof id !== "string" || !/^[a-z0-9]{1,32}$/.test(id)) return false;
    if (seen.has(id)) return false;
    if (typeof name !== "string" || !name) return false;
    if (typeof category !== "string" || !CATEGORIES.has(category)) return false;
    if (iconType !== "material" && iconType !== "svg") return false;
    if (urlPrefix !== undefined && typeof urlPrefix !== "string") return false;
    if (urlPrefix && !SAFE_PREFIX.test(urlPrefix)) return false;
    if (network.code !== undefined && !CODE_KINDS.has(network.code as string))
      return false;
    seen.add(id);
    return true;
  });
  if (!networks.length) return null;
  for (const network of networks) {
    if (network.motif) network.motif = cleanMarkup(network.motif);
  }
  return { revision: value.revision, networks };
}

/** Nothing newer there, no internet, or the file is broken: null */
async function fetched(signal?: AbortSignal): Promise<Catalogue | null> {
  if (!CATALOGUE_URL) return null;
  try {
    const response = await fetch(CATALOGUE_URL, { cache: "no-cache", signal });
    if (!response.ok) return null;
    const fresh = clean(await response.json());
    return fresh && fresh.revision > catalogue.revision ? fresh : null;
  } catch {
    return null;
  }
}

const keep = async (fresh: Catalogue, apply = true) => {
  if (apply) catalogue = fresh;
  const store = await saving();
  await store.set("catalogue", fresh);
  await store.save();
};

/**
 * The list to start with: the saved one when it is newer than the built-in
 * copy. Awaited before the first screen is drawn, so the networks never
 * change under somebody's hands later.
 *
 * The website also waits a moment for its own /networks.json, which is the
 * file somebody has just replaced on the server; the phone does not hold the
 * first screen for the network and takes a newer list at the next start
 */
export async function loadNetworks(): Promise<void> {
  try {
    const saved = clean(await (await saving()).get<Catalogue>("catalogue"));
    if (saved && saved.revision > catalogue.revision) catalogue = saved;
  } catch (error) {
    console.error(error);
  }
  const { isTauri } = await import("@/platform");
  if (isTauri) return;
  const stop = new AbortController();
  const late = setTimeout(() => stop.abort(), 1500);
  const fresh = await fetched(stop.signal);
  clearTimeout(late);
  if (fresh) await keep(fresh).catch(console.error);
}

/**
 * Looks for a newer list once there is the internet. What it finds is used
 * the next time the app starts: swapping the networks while somebody is
 * looking at them would redraw the screen under their fingers
 */
export async function refreshNetworks(): Promise<boolean> {
  const fresh = await fetched();
  if (!fresh) return false;
  // only what is saved changes; `catalogue` keeps what the screens drew with
  await keep(fresh, false);
  return true;
}
