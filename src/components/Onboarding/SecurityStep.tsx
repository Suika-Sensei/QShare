import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon, Switch } from "material-react";
import { Button } from "@/components/ui";
import { SetPinDialog } from "@/components/AppLock";
import {
  canUseBiometric,
  disableBiometric,
  enableBiometric,
  useBiometricEnabled,
  useLockEnabled,
} from "@/hooks/useAppLock";

/** Optional: a PIN (and, where the phone supports it, a fingerprint/face
 * unlock bound to the OS keystore) - entirely skippable, set up later in
 * Settings just the same */
export default function SecurityStep() {
  const { t } = useTranslation();
  const lockEnabled = useLockEnabled();
  const biometricEnabled = useBiometricEnabled();
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [settingPin, setSettingPin] = useState(false);

  useEffect(() => {
    canUseBiometric().then(setBiometricAvailable);
  }, []);

  return (
    <div className="flex w-full max-w-xs flex-col items-center gap-3">
      {lockEnabled ? (
        <div className="flex w-full items-center gap-3 rounded-3xl bg-[var(--md-sys-color-surface-container)] p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
            <Icon name="check" />
          </span>
          <span className="flex flex-col text-left">
            <span className="text-base text-[var(--md-sys-color-on-surface)]">
              {t("lock.onHint")}
            </span>
            <button
              type="button"
              onClick={() => setSettingPin(true)}
              className="w-fit cursor-pointer border-none bg-transparent p-0 text-sm text-[var(--md-sys-color-primary)]"
            >
              {t("lock.change")}
            </button>
          </span>
        </div>
      ) : (
        <Button className="w-full" icon="lock" onClick={() => setSettingPin(true)}>
          {t("onboarding.security.setPin")}
        </Button>
      )}

      {lockEnabled && biometricAvailable && (
        <div className="flex w-full items-center gap-3 rounded-3xl bg-[var(--md-sys-color-surface-container)] p-4">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]">
            <Icon name="fingerprint" />
          </span>
          <span className="flex-1 text-base text-[var(--md-sys-color-on-surface)]">
            {t("lock.biometric")}
          </span>
          <Switch
            selected={biometricEnabled}
            onChange={() =>
              biometricEnabled
                ? disableBiometric()
                : enableBiometric(t("lock.title"))
            }
          />
        </div>
      )}

      <p className="m-0 text-center text-sm text-[var(--md-sys-color-on-surface-variant)]">
        {t("onboarding.security.hint")}
      </p>

      <SetPinDialog open={settingPin} onClose={() => setSettingPin(false)} />
    </div>
  );
}
