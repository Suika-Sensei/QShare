import { isTauri } from "./index";

/**
 * Updates from our own website (Android only).
 *
 * The phone asks `https://qshare.app/update/android.json`, checks the
 * detached Ed25519 signature next to it, downloads the APK and hands it to
 * Android. Where to look and whose signature counts is compiled into the
 * app (`UpdateSource.kt`), so a page can never point the updater elsewhere.
 *
 * With the subscription on, a background worker repeats the check and
 * posts a notification when a new version shows up.
 *
 * Everywhere else (desktop, the website, iOS) all of this quietly does
 * nothing and the app simply does not offer updating.
 */

export interface InstalledApp {
  version: string;
  versionCode: number;
  /** Android lets us install (the "unknown apps" permission is granted) */
  canInstall: boolean;
  /** How the previous install ended: installed | cancelled | failed | pending */
  lastInstall: string;
  /** False when this build was made without an update source in `.env` */
  configured: boolean;
}

export interface UpdateCheck {
  /** The site answered with a manifest we could verify */
  reachable: boolean;
  /** There is a newer version than the installed one */
  available: boolean;
  version?: string;
  versionCode?: number;
  notes?: string;
  /** Bytes of the APK */
  size?: number;
  /** Already downloaded and checked, ready to install */
  ready?: boolean;
}

export interface Subscription {
  on: boolean;
  hours: number;
}

const NOTHING: UpdateCheck = { reachable: false, available: false };

/**
 * Whether this build can update itself at all: an Android build whose
 * `.env` named an update site and a key to trust
 */
export async function updatesAvailable(): Promise<boolean> {
  return (await installedApp())?.configured ?? false;
}

/** Only Android builds carry the plugin */
export const updatesSupported = () =>
  isTauri && /android/i.test(navigator.userAgent);

async function call<T>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T | null> {
  if (!updatesSupported()) return null;
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    return await invoke<T>(`plugin:qshare-update|${command}`, args ?? {});
  } catch {
    return null;
  }
}

export const installedApp = () => call<InstalledApp>("current");

/** Asks the site. `reachable: false` when it could not be read or verified */
export async function checkForUpdate(language: string): Promise<UpdateCheck> {
  return (await call<UpdateCheck>("check", { language })) ?? NOTHING;
}

/**
 * Downloads the release the last check found. Rejects (returns false) when
 * the file is broken, the connection dies or `cancelDownload` was called
 */
export async function downloadUpdate(): Promise<boolean> {
  if (!updatesSupported()) return false;
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("plugin:qshare-update|download");
    return true;
  } catch {
    return false;
  }
}

export const cancelDownload = () => call("cancel");

/**
 * Hands the file to Android. Resolves with `asked: true` when the phone
 * first had to be sent to the "allow installing apps" system page - then
 * the call has to be repeated once the person comes back
 */
export async function installUpdate(): Promise<"asked" | "started" | "failed"> {
  if (!updatesSupported()) return "failed";
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    const result = await invoke<{ asked: boolean }>(
      "plugin:qshare-update|install",
    );
    return result.asked ? "asked" : "started";
  } catch {
    return "failed";
  }
}

/** Follows the download, 0..1 */
export async function onDownloadProgress(
  run: (progress: number) => void,
): Promise<() => void> {
  if (!updatesSupported()) return () => {};
  try {
    const { addPluginListener } = await import("@tauri-apps/api/core");
    const listener = await addPluginListener<{ progress: number }>(
      "qshare-update",
      "download",
      (event) => run(event.progress),
    );
    return () => listener.unregister();
  } catch {
    return () => {};
  }
}

/** How the install Android was asked to do ended */
export async function onInstallResult(
  run: (state: string, message: string) => void,
): Promise<() => void> {
  if (!updatesSupported()) return () => {};
  try {
    const { addPluginListener } = await import("@tauri-apps/api/core");
    const listener = await addPluginListener<{ state: string; message: string }>(
      "qshare-update",
      "install",
      (event) => run(event.state, event.message),
    );
    return () => listener.unregister();
  } catch {
    return () => {};
  }
}

export async function updateSubscription(): Promise<Subscription> {
  return (await call<Subscription>("subscription")) ?? { on: false, hours: 12 };
}

/**
 * Turns the background check on. The words are shown in the notification;
 * "{version}" in them is replaced by the version that was found, so they
 * have to be passed in the person's own language
 */
export const subscribeToUpdates = (
  title: string,
  text: string,
  /** 0: as often as UPDATE_EVERY_HOURS in `.env` says */
  hours = 0,
) => call("subscribe", { hours, title, text });

export const unsubscribeFromUpdates = () => call("unsubscribe");
