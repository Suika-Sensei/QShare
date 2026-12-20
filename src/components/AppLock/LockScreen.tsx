import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import { unlock, unlockWithBiometric, useBiometricEnabled } from "@/hooks/useAppLock";

const LENGTH = 4;
const PAD = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "back"];

/** Blocks the whole app until the right PIN is typed (or a fingerprint/face
 * check succeeds, when the user turned that on) */
export default function LockScreen() {
  const { t } = useTranslation();
  const [pin, setPin] = useState("");
  const [failed, setFailed] = useState(false);
  const biometricEnabled = useBiometricEnabled();

  useEffect(() => {
    if (pin.length < LENGTH) return;
    let cancelled = false;
    unlock(pin).then((ok) => {
      if (cancelled) return;
      if (!ok) {
        setFailed(true);
        setPin("");
      }
    });
    return () => {
      cancelled = true;
    };
  }, [pin]);

  useEffect(() => {
    if (!biometricEnabled) return;
    let cancelled = false;
    unlockWithBiometric(t("lock.title")).then((ok) => {
      if (cancelled || ok) return;
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const press = (key: string) => {
    setFailed(false);
    if (key === "back") setPin((p) => p.slice(0, -1));
    else if (key && pin.length < LENGTH) setPin((p) => p + key);
  };

  return (
    <div className="fixed inset-0 z-[3000] flex flex-col items-center justify-center gap-8 bg-[var(--md-sys-color-background)] px-6">
      <Icon
        name="lock"
        filled
        size={40}
        className="text-[var(--md-sys-color-primary)]"
      />
      <div className="flex flex-col items-center gap-3">
        <p className="m-0 text-base text-[var(--md-sys-color-on-surface)]">
          {t("lock.enterPin")}
        </p>
        <div className={`flex gap-3 ${failed ? "animate-[shake_400ms]" : ""}`}>
          {Array.from({ length: LENGTH }, (_, i) => (
            <span
              key={i}
              className={`h-3.5 w-3.5 rounded-full ${
                i < pin.length
                  ? "bg-[var(--md-sys-color-primary)]"
                  : "bg-[var(--md-sys-color-surface-container-highest)]"
              }`}
            />
          ))}
        </div>
        {failed && (
          <p className="m-0 text-sm text-[var(--md-sys-color-error)]">
            {t("lock.wrong")}
          </p>
        )}
      </div>
      <div className="grid w-full max-w-[260px] grid-cols-3 gap-3">
        {PAD.map((key, i) => (
          <button
            key={i}
            type="button"
            disabled={!key}
            onClick={() => press(key)}
            className={`flex h-16 cursor-pointer items-center justify-center rounded-full border-none text-xl text-[var(--md-sys-color-on-surface)] transition-transform active:scale-95 disabled:cursor-default ${
              key ? "bg-[var(--md-sys-color-surface-container-high)]" : "bg-transparent"
            }`}
          >
            {key === "back" ? <Icon name="backspace" /> : key}
          </button>
        ))}
      </div>
      {biometricEnabled && (
        <button
          type="button"
          onClick={() => unlockWithBiometric(t("lock.title"))}
          className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border-none bg-[var(--md-sys-color-surface-container-high)] text-[var(--md-sys-color-on-surface)]"
        >
          <Icon name="fingerprint" />
        </button>
      )}
    </div>
  );
}
