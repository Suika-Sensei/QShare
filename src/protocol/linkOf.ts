import { getNetworkById } from "@/components/SocialNetworkIcon";
import { normalizeValue, stripMmi } from "./normalize";

/**
 * The full address of one contact ("https://t.me/name", "tel:+380..."), or
 * just the value where there is no address (wallets). Empty if not filled in
 */
export function linkOf(networkId: string, rawValue: string): string {
  const config = getNetworkById(networkId);
  let value = normalizeValue(config?.valueType, rawValue);
  if (!value) return "";

  const prefix = config?.urlPrefix ?? "";
  if (prefix === "tel:") value = stripMmi(value);
  // "t.me/" + "@name" and "tiktok.com/@" + "@name" must not keep the "@"
  if (/[/@]$/.test(prefix)) value = value.replace(/^@/, "");
  return prefix + value;
}
