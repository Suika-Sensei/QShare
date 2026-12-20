import { isTauri } from "./index";

/**
 * Showing the card over NFC (Android). The phone pretends to be a tag
 * holding the share link, so the other person only has to hold their
 * phone against it - they need no app of their own.
 *
 * Everything here is quiet about failure: on a desktop, on the web, or on
 * a phone without NFC the app simply does not offer it.
 */

export interface NfcStatus {
  /** The phone has NFC and can pretend to be a tag */
  supported: boolean;
  /** NFC is switched on in the system settings */
  enabled: boolean;
}

const OFF: NfcStatus = { supported: false, enabled: false };

async function call<T>(command: string, args?: Record<string, unknown>): Promise<T | null> {
  if (!isTauri) return null;
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    return await invoke<T>(`plugin:qshare-nfc|${command}`, args ?? {});
  } catch {
    return null;
  }
}

export async function nfcStatus(): Promise<NfcStatus> {
  return (await call<NfcStatus>("status")) ?? OFF;
}

/** Starts handing out this link to whoever taps the phone */
export const nfcShare = (url: string) => call("share", { url });

export const nfcStop = () => call("stop");

/** Called when a reader has just taken the card */
export async function onNfcHandedOver(run: () => void): Promise<() => void> {
  if (!isTauri) return () => {};
  try {
    const { addPluginListener } = await import("@tauri-apps/api/core");
    const listener = await addPluginListener("qshare-nfc", "handedOver", run);
    return () => listener.unregister();
  } catch {
    return () => {};
  }
}
