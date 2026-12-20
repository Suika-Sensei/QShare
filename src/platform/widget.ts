/**
 * Home screen widgets (Android). MainActivity adds `QShareWidget` to the web
 * view; on other platforms it does not exist and everything here is a no-op
 */
interface WidgetBridge {
  update(json: string): void;
  takePendingProfile(): string;
}

const bridge = (): WidgetBridge | undefined =>
  (window as unknown as { QShareWidget?: WidgetBridge }).QShareWidget;

export const hasWidgets = () => !!bridge();

export interface WidgetProfile {
  id: string;
  label: string;
  /** PNG of the QR code as base64, without the "data:" prefix */
  png: string;
}

export function updateWidgets(activeId: string, profiles: WidgetProfile[]) {
  bridge()?.update(JSON.stringify({ active: activeId, profiles }));
}

/** The profile a widget was tapped for, if the app was opened by one */
export function takePendingProfile(): string | null {
  return bridge()?.takePendingProfile() || null;
}

export const PROFILE_EVENT = "qshare:profile";
