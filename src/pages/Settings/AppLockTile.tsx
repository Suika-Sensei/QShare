import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Switch } from "material-react";
import { ConfirmDialog } from "@/components/ui";
import { SetPinDialog } from "@/components/AppLock";
import {
  canUseBiometric,
  disableBiometric,
  disableLock,
  enableBiometric,
  useBiometricEnabled,
  useLockEnabled,
} from "@/hooks/useAppLock";
import SettingsTile from "./SettingsTile";

/** Turning the PIN lock on/off, and changing it once it is on */
export default function AppLockTile() {
  const { t } = useTranslation();
  const enabled = useLockEnabled();
  const biometricEnabled = useBiometricEnabled();
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [settingPin, setSettingPin] = useState(false);
  const [confirmOff, setConfirmOff] = useState(false);

  useEffect(() => {
    canUseBiometric().then(setBiometricAvailable);
  }, []);

  return (
    <>
      <SettingsTile
        icon="lock"
        title={t("lock.title")}
        hint={t(enabled ? "lock.onHint" : "lock.offHint")}
        onClick={() => (enabled ? setConfirmOff(true) : setSettingPin(true))}
      >
        <Switch selected={enabled} />
      </SettingsTile>
      {enabled && (
        <SettingsTile
          icon="password"
          title={t("lock.change")}
          hint={t("lock.changeHint")}
          onClick={() => setSettingPin(true)}
        />
      )}
      {enabled && biometricAvailable && (
        <SettingsTile
          icon="fingerprint"
          title={t("lock.biometric")}
          hint={t(biometricEnabled ? "lock.onHint" : "lock.offHint")}
          onClick={() =>
            biometricEnabled
              ? disableBiometric()
              : enableBiometric(t("lock.title"))
          }
        >
          <Switch selected={biometricEnabled} />
        </SettingsTile>
      )}

      <SetPinDialog open={settingPin} onClose={() => setSettingPin(false)} />
      <ConfirmDialog
        open={confirmOff}
        title={t("lock.offTitle")}
        text={t("lock.offText")}
        confirm={t("lock.offConfirm")}
        onConfirm={() => {
          setConfirmOff(false);
          disableLock();
        }}
        onCancel={() => setConfirmOff(false)}
      />
    </>
  );
}
