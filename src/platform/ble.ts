import { isTauri } from "./index";

/**
 * Showing the card over Bluetooth LE and picking one up from a phone
 * nearby (Android). Nothing leaves the room and no pairing is needed:
 * the phone showing a card serves it, the phone looking for one reads it.
 */

export interface BleStatus {
  supported: boolean;
  enabled: boolean;
  canAdvertise: boolean;
  /** The "nearby devices" permission has been given */
  granted: boolean;
  advertising: boolean;
  scanning: boolean;
}

export interface BlePhone {
  address: string;
  /** What the other side calls itself, empty if it did not say */
  name: string;
  /** Signal strength, dBm: closer is higher */
  rssi: number;
}

const OFF: BleStatus = {
  supported: false,
  enabled: false,
  canAdvertise: false,
  granted: false,
  advertising: false,
  scanning: false,
};

async function call<T>(command: string, args?: Record<string, unknown>): Promise<T> {
  if (!isTauri) throw new Error("no bluetooth here");
  const { invoke } = await import("@tauri-apps/api/core");
  return invoke<T>(`plugin:qshare-ble|${command}`, args ?? {});
}

async function quiet<T>(command: string, args?: Record<string, unknown>): Promise<T | null> {
  try {
    return await call<T>(command, args);
  } catch {
    return null;
  }
}

export async function bleStatus(): Promise<BleStatus> {
  return (await quiet<BleStatus>("status")) ?? OFF;
}

/** Asks for "nearby devices"; true if it may go ahead */
export async function bleAsk(): Promise<boolean> {
  const answer = await quiet<{ granted: boolean }>("request_permissions");
  return !!answer?.granted;
}

export const bleAdvertise = (payload: string, name: string) =>
  call("advertise", { payload, name });

export const bleStopAdvertising = () => quiet("stop_advertising");

export const bleScan = () => call("scan");

export const bleStopScan = () => quiet("stop_scan");

/** Pulls the card off the chosen phone; throws with a reason if it cannot */
export async function bleFetch(address: string): Promise<string> {
  const answer = await call<{ payload: string }>("fetch", { address });
  return answer.payload;
}

async function listen(
  event: string,
  run: (payload: never) => void,
): Promise<() => void> {
  if (!isTauri) return () => {};
  try {
    const { addPluginListener } = await import("@tauri-apps/api/core");
    const listener = await addPluginListener("qshare-ble", event, run);
    return () => listener.unregister();
  } catch {
    return () => {};
  }
}

/** A phone showing a card has been seen nearby */
export const onBlePhone = (run: (phone: BlePhone) => void) =>
  listen("found", run as (payload: never) => void);

/** Somebody has just taken the card off this phone */
export const onBleTaken = (run: () => void) =>
  listen("taken", run as (payload: never) => void);
