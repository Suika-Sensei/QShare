import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { useSocialNetworks } from "@/context";
import { blobToBase64, renderQrPng } from "@/components/QRCode/renderPng";
import { encodeShareWithPictures } from "@/protocol/qshareProtocol";
import { shareEntries } from "@/protocol/shareEntries";
import { sharePictures } from "./useSharePictures";
import { SHARE_ORIGIN } from "@/protocol/shareOrigin";
import {
  PROFILE_EVENT,
  hasWidgets,
  takePendingProfile,
  updateWidgets,
} from "@/platform/widget";
import { navigateTo } from "./navigate";
import { isOn, setActiveProfile, useProfiles } from "./useProfiles";

const SIZE = 720;
/** A widget is small on screen: a picture only while the code stays sparse */
const WIDGET_LIMITS: [number, number] = [900, 1200];

/**
 * Keeps the home screen widgets up to date: whenever a profile, a network or
 * the colours change, the codes of all profiles are drawn again and handed to
 * the app. A tap on a widget switches to its profile
 */
export default function useWidgetSync() {
  const { t } = useTranslation();
  const { saved, loading } = useSocialNetworks();
  const { list, activeId } = useProfiles();

  // a widget was tapped: the app opens on that profile
  useEffect(() => {
    if (!hasWidgets()) return;
    const open = (id: string) => {
      setActiveProfile(id);
      navigateTo("home");
    };
    const pending = takePendingProfile();
    if (pending) open(pending);
    const onEvent = (event: Event) =>
      open((event as CustomEvent<string>).detail);
    window.addEventListener(PROFILE_EVENT, onEvent);
    return () => window.removeEventListener(PROFILE_EVENT, onEvent);
  }, []);

  useEffect(() => {
    if (!hasWidgets() || loading) return;
    // not on every keystroke
    const timer = setTimeout(async () => {
      const style = getComputedStyle(document.body);
      const dark = document.body.classList.contains("dark");
      const ink =
        style
          .getPropertyValue(
            dark
              ? "--md-sys-color-on-primary"
              : "--md-sys-color-on-primary-container",
          )
          .trim() || "#4D3D75";

      const profiles = [];
      for (const p of list) {
        const entries = shareEntries(
          saved.map((n) => ({ ...n, enabled: isOn(p, n) })),
        );
        if (!entries.length) continue;
        const { photo, banner } = p.account;
        const data = encodeShareWithPictures(
          entries,
          SHARE_ORIGIN,
          p.account,
          await sharePictures(photo, banner),
          WIDGET_LIMITS,
        );
        profiles.push({
          id: p.id,
          label:
            p.name.trim() ||
            (p.kind === "payment"
              ? t("profiles.payment")
              : t("profiles.personal")),
          png: await blobToBase64(await renderQrPng({ data, ink, size: SIZE })),
        });
      }
      updateWidgets(activeId, profiles);
    }, 800);
    return () => clearTimeout(timer);
  }, [saved, loading, list, activeId, t]);
}
