import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch } from "material-react";
import { Button } from "@/components/ui";
import {
  cancelDownload,
  checkForUpdate,
  downloadUpdate,
  installUpdate,
  onDownloadProgress,
  onInstallResult,
  subscribeToUpdates,
  unsubscribeFromUpdates,
  updateSubscription,
  updatesSupported,
  updatesAvailable,
  type UpdateCheck,
} from "@/platform/update";
import SettingsTile from "./SettingsTile";

type Stage = "idle" | "checking" | "found" | "downloading" | "ready" | "failed";

function megabytes(bytes?: number) {
  if (!bytes) return "";
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/**
 * Updating from the website: a check by hand, the download with its
 * progress, and the subscription that looks in the background.
 *
 * Shown only on Android builds, where the plugin exists
 */
export default function UpdateTiles() {
  const { t, i18n } = useTranslation();
  const [stage, setStage] = useState<Stage>("idle");
  const [found, setFound] = useState<UpdateCheck | null>(null);
  const [progress, setProgress] = useState(0);
  const [subscribed, setSubscribed] = useState(false);
  const [note, setNote] = useState("");
  const [available, setAvailable] = useState(false);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    updatesAvailable().then(setAvailable);
    updateSubscription().then(({ on }) => setSubscribed(on));
    const stops: Array<() => void> = [];
    onDownloadProgress((value) => setProgress(value)).then((stop) =>
      stops.push(stop),
    );
    onInstallResult((state, message) => {
      if (state === "failed") setNote(message || t("update.installFailed"));
      if (state === "cancelled") setNote(t("update.installCancelled"));
    }).then((stop) => stops.push(stop));
    return () => {
      alive.current = false;
      stops.forEach((stop) => stop());
    };
  }, [t]);

  const check = useCallback(async () => {
    setNote("");
    setStage("checking");
    const result = await checkForUpdate(i18n.language);
    if (!alive.current) return;
    setFound(result);
    if (!result.reachable) {
      setStage("failed");
      setNote(t("update.unreachable"));
      return;
    }
    if (!result.available) {
      setStage("idle");
      setNote(t("update.upToDate"));
      return;
    }
    setStage(result.ready ? "ready" : "found");
  }, [i18n.language, t]);

  const download = useCallback(async () => {
    setProgress(0);
    setStage("downloading");
    const ok = await downloadUpdate();
    if (!alive.current) return;
    setStage(ok ? "ready" : "failed");
    if (!ok) setNote(t("update.downloadFailed"));
  }, [t]);

  const install = useCallback(async () => {
    const result = await installUpdate();
    if (result === "asked") setNote(t("update.allowInstall"));
    if (result === "failed") setNote(t("update.installFailed"));
  }, [t]);

  const toggleSubscription = useCallback(async () => {
    if (subscribed) {
      await unsubscribeFromUpdates();
      setSubscribed(false);
      return;
    }
    await subscribeToUpdates(t("update.notifyTitle"), t("update.notifyText"));
    setSubscribed(true);
  }, [subscribed, t]);

  if (!updatesSupported() || !available) return null;

  const hint =
    stage === "checking"
      ? t("update.checking")
      : stage === "downloading"
        ? `${Math.round(progress * 100)} %`
        : note || t("update.checkHint");

  return (
    <>
      <SettingsTile
        icon="system_update"
        title={t("update.title")}
        hint={hint}
        onClick={stage === "checking" ? undefined : check}
      />

      {(stage === "found" || stage === "downloading" || stage === "ready") &&
        found?.version && (
          <div className="flex flex-col gap-3 rounded-3xl bg-[var(--md-sys-color-surface-container)] p-4 lg:col-span-2">
            <span className="text-base text-[var(--md-sys-color-on-surface)]">
              {t("update.found", { version: found.version })}
              {found.size ? ` · ${megabytes(found.size)}` : ""}
            </span>
            {found.notes && (
              <p className="m-0 whitespace-pre-line text-sm leading-6 text-[var(--md-sys-color-on-surface-variant)]">
                {found.notes}
              </p>
            )}
            {stage === "downloading" && (
              <div className="h-1 w-full overflow-hidden rounded-full bg-[var(--md-sys-color-surface-container-highest)]">
                <div
                  className="h-full rounded-full bg-[var(--md-sys-color-primary)] transition-[width] duration-200"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            )}
            <div className="flex gap-2">
              {stage === "found" && (
                <Button icon="download" onClick={download}>
                  {t("update.download")}
                </Button>
              )}
              {stage === "downloading" && (
                <Button tone="neutral" icon="close" onClick={cancelDownload}>
                  {t("common.cancel")}
                </Button>
              )}
              {stage === "ready" && (
                <Button icon="install_mobile" onClick={install}>
                  {t("update.install")}
                </Button>
              )}
            </div>
          </div>
        )}

      <SettingsTile
        icon="notifications_active"
        title={t("update.subscribe")}
        hint={t(subscribed ? "update.subscribeOn" : "update.subscribeOff")}
        onClick={toggleSubscription}
      >
        <Switch selected={subscribed} />
      </SettingsTile>
    </>
  );
}
