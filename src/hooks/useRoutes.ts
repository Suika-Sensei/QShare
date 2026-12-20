import { useEffect } from "react";
import { ROUTE_EVENT, takePendingRoute } from "@/platform/routes";
import { navigateTo, openHomeTab } from "./navigate";

/** The Quick Settings tile and the launcher shortcuts, by their short name */
const ROUTES: Record<string, () => void> = {
  share: () => {
    navigateTo("home");
    openHomeTab("qrcode");
  },
  scan: () => {
    navigateTo("home");
    openHomeTab("scan");
  },
  contacts: () => navigateTo("contacts"),
};

/**
 * Opens the tab the app was asked for: once at startup (the app was not
 * running) and on every later tap (it was)
 */
export default function useRoutes() {
  useEffect(() => {
    const open = (name: string) => ROUTES[name]?.();
    const pending = takePendingRoute();
    if (pending) open(pending);
    const onEvent = (event: Event) => open((event as CustomEvent<string>).detail);
    window.addEventListener(ROUTE_EVENT, onEvent);
    return () => window.removeEventListener(ROUTE_EVENT, onEvent);
  }, []);
}
