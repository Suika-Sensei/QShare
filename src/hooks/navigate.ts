/**
 * Switching screens from anywhere. The asked-for screen is also kept here,
 * because whoever asks (the Quick Settings tile, a launcher shortcut) can
 * be mounted before the navigation is: the event would then be shouted
 * into an empty room, so the newcomer takes it on mount instead
 */

/** Lets any screen switch the tab of the main navigation */
export const NAVIGATE_EVENT = "qshare:navigate";

let pendingTab: string | null = null;

export const navigateTo = (id: string) => {
  pendingTab = id;
  window.dispatchEvent(new CustomEvent(NAVIGATE_EVENT, { detail: id }));
};

/** The tab asked for while nobody was listening, once */
export function takePendingTab(): string | null {
  const id = pendingTab;
  pendingTab = null;
  return id;
}

/** Lets anything open one of the Home tabs: "pinned", "qrcode", "scan" */
export const HOME_TAB_EVENT = "qshare:home-tab";

let pendingHomeTab: string | null = null;

export const openHomeTab = (id: string) => {
  pendingHomeTab = id;
  window.dispatchEvent(new CustomEvent(HOME_TAB_EVENT, { detail: id }));
};

export function takePendingHomeTab(): string | null {
  const id = pendingHomeTab;
  pendingHomeTab = null;
  return id;
}
