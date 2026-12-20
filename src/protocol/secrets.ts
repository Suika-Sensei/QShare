/**
 * Cards that hold something the camera should read back as-is: a Wi-Fi
 * network, a password, a piece of text. None of them ever goes into the
 * shared code (they are pinOnly in socialNetworks.json) — they live on the
 * pinned screen and are shown to one phone at a time.
 */
import { getNetworkById } from "@/components/SocialNetworkIcon";

export type WifiAuth = "WPA" | "WEP" | "nopass";

export interface Wifi {
  ssid: string;
  password: string;
  auth: WifiAuth;
  /** The network does not announce its name: the phone has to be told */
  hidden?: boolean;
}

/** `\ ; , : "` carry meaning in the WIFI: format and have to be escaped */
const escape = (text: string) => text.replace(/([\\;,:"])/g, "\\$1");

const unescape = (text: string) => text.replace(/\\(.)/g, "$1");

/** The string a phone reads to join a network, as stored and as encoded */
export function wifiValue({ ssid, password, auth, hidden }: Wifi): string {
  if (!ssid.trim()) return "";
  const parts = [`T:${auth}`, `S:${escape(ssid)}`];
  if (auth !== "nopass") parts.push(`P:${escape(password)}`);
  if (hidden) parts.push("H:true");
  return `WIFI:${parts.join(";")};;`;
}

/** The other way round, so the dialog can be re-opened on a saved card */
export function parseWifi(value: string): Wifi {
  const empty: Wifi = { ssid: "", password: "", auth: "WPA" };
  if (!value.startsWith("WIFI:")) return { ...empty, ssid: value };

  const found: Record<string, string> = {};
  // split on ";" that is not escaped
  for (const part of value.slice(5).split(/(?<!\\);/)) {
    const colon = part.indexOf(":");
    if (colon > 0) found[part.slice(0, colon)] = unescape(part.slice(colon + 1));
  }
  const auth = found.T as WifiAuth;
  return {
    ssid: found.S ?? "",
    password: found.P ?? "",
    auth: auth === "WEP" || auth === "nopass" ? auth : "WPA",
    hidden: found.H === "true",
  };
}

/** True where the value must not be printed next to the code */
export const isSecret = (networkId: string) =>
  getNetworkById(networkId)?.valueType === "secret";

export const mask = (value: string) => "•".repeat(Math.min(value.length, 12));

/**
 * What is written under a card: the name of the Wi-Fi instead of the whole
 * WIFI: string, dots instead of a password, the text itself otherwise
 */
export function shownValue(networkId: string, value: string): string {
  const type = getNetworkById(networkId)?.valueType;
  if (type === "wifi") return parseWifi(value).ssid;
  if (type === "secret") return mask(value);
  return value;
}
