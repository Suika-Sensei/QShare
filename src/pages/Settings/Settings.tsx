import { reveal } from "@/hooks/reveal";
import { useTranslation } from "react-i18next";
import { useState } from "react";
import { clearScans } from "@/hooks/useScanHistory";
import { clearPeople } from "@/hooks/useContacts";
import { disableLock, useLockEnabled } from "@/hooks/useAppLock";
import { replayOnboarding } from "@/hooks/useOnboarding";
import { openLink } from "@/platform";
import { GITHUB_URL } from "@/config";
import AppearanceCard from "./AppearanceCard";
import SettingsTile from "./SettingsTile";
import AboutCard from "./AboutCard";
import BackupTiles from "./BackupTiles";
import AppLockTile from "./AppLockTile";
import UpdateTiles from "./UpdateTiles";
import LanguageCard from "./LanguageCard";
import { ConfirmDialog } from "@/components/ui";
import { ThemeSelector } from "@/components/ThemeSelector";
import { useSocialNetworks } from "@/context";
import { generateRandomProfile } from "@/context/randomProfile";
import { updateProfile } from "@/hooks/useProfile";
import { resetProfiles } from "@/hooks/useProfiles";
import { useIsDarkTheme } from "@/hooks/useIsDarkTheme";
import { canAddTile, requestAddTile } from "@/platform/routes";

export default function Settings() {
  const [confirmClear, setConfirmClear] = useState(false);
  const { resetToDefault, fillWithRandomData } = useSocialNetworks();
  const isDark = useIsDarkTheme();
  const lockEnabled = useLockEnabled();
  const { t } = useTranslation();

  const handleClearData = async () => {
    setConfirmClear(false);
    if (lockEnabled) await disableLock();
    localStorage.clear();
    resetProfiles();
    await clearScans();
    await clearPeople();
    await resetToDefault();
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-4 px-4 pb-8 pt-[calc(env(safe-area-inset-top,0px)+16px)]">
        <h1 className="m-0 text-[22px] font-normal text-[var(--md-sys-color-on-surface)]">
          {t("nav.settings")}
        </h1>

        <div className="grid gap-3 lg:grid-cols-2">
          <AboutCard />
          <LanguageCard />

          <SettingsTile
            icon="palette"
            title={t("settings.theme")}
            hint={t(isDark ? "settings.dark" : "settings.light")}
          >
            <ThemeSelector />
          </SettingsTile>
          <div ref={reveal} data-reveal className="lg:col-span-2">
            <AppearanceCard />
          </div>
          {canAddTile() && (
            <SettingsTile
              icon="dashboard_customize"
              title={t("settings.tile")}
              hint={t("settings.tileHint")}
              onClick={requestAddTile}
            />
          )}
          <SettingsTile
            icon="auto_stories"
            title={t("settings.guide")}
            hint={t("settings.guideHint")}
            onClick={replayOnboarding}
          />
          {GITHUB_URL && (
            <SettingsTile
              icon="code"
              title={t("settings.github")}
              hint={t("settings.githubHint")}
              onClick={() => openLink(GITHUB_URL)}
            />
          )}
          <AppLockTile />
          <UpdateTiles />
          <BackupTiles />
          <SettingsTile
            icon="delete"
            title={t("settings.clear")}
            hint={t("settings.clearHint")}
            onClick={() => setConfirmClear(true)}
            danger
          />
          {__DEBUG__ && (
            <SettingsTile
              icon="casino"
              title={t("settings.random")}
              hint={t("settings.debugOnly")}
              onClick={() => {
                fillWithRandomData();
                updateProfile(generateRandomProfile());
              }}
            />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirmClear}
        title={t("settings.clearTitle")}
        text={t("settings.clearText")}
        confirm={t("settings.clearConfirm")}
        onConfirm={handleClearData}
        onCancel={() => setConfirmClear(false)}
      />
    </div>
  );
}
