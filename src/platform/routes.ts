/**
 * Where the app was asked to open: the Quick Settings tile and the
 * launcher shortcuts (Android, see Routes.kt). Everywhere else there is
 * no bridge and all of this is a no-op
 */
interface RouteBridge {
  takePendingRoute?(): string;
  canAddTile?(): boolean;
  requestAddTile?(): void;
}

const bridge = (): RouteBridge | undefined =>
  (window as unknown as { QShareWidget?: RouteBridge }).QShareWidget;

/** The tab asked for, if the app was opened by the tile or a shortcut */
export function takePendingRoute(): string | null {
  return bridge()?.takePendingRoute?.() || null;
}

export const ROUTE_EVENT = "qshare:route";

/** Android 13+: the phone can offer to put the tile in the shade */
export const canAddTile = () => !!bridge()?.canAddTile?.();

export const requestAddTile = () => bridge()?.requestAddTile?.();
