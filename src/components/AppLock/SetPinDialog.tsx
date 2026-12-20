import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Dialog, useBack } from "material-react";
import { Button } from "@/components/ui";
import { setPin } from "@/hooks/useAppLock";
import { toast } from "@/hooks/toast";

const LENGTH = 4;

interface Props {
  open: boolean;
  onClose: () => void;
}

/** Asks for a new PIN twice, then turns the lock on (or changes it) */
export default function SetPinDialog({ open, onClose }: Props) {
  const { t } = useTranslation();
  const [first, setFirst] = useState("");
  const [pin, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  useBack(open, onClose);

  const reset = () => {
    setFirst("");
    setValue("");
    setBusy(false);
  };

  const digits = (value: string) => value.replace(/\D/g, "").slice(0, LENGTH);

  const submit = async () => {
    if (!first) {
      if (pin.length < LENGTH) return;
      setFirst(pin);
      setValue("");
      return;
    }
    if (pin.length < LENGTH) return;
    if (pin !== first) {
      toast(t("lock.mismatch"));
      setValue("");
      return;
    }
    setBusy(true);
    await setPin(pin);
    reset();
    onClose();
  };

  return createPortal(
    <div className="relative z-[2000]">
      <Dialog
        open={open}
        onClosed={() => {
          reset();
          onClose();
        }}
        className="fixed inset-0 m-auto w-[min(360px,calc(100%-48px))] max-w-[min(360px,calc(100%-48px))]"
      >
        <span slot="headline" className="p-6 pb-0">
          {t(first ? "lock.confirmPin" : "lock.newPin")}
        </span>
        <div slot="content" className="px-6 py-4">
          <input
            autoFocus
            inputMode="numeric"
            type="password"
            maxLength={LENGTH}
            value={pin}
            onChange={(event) => setValue(digits(event.target.value))}
            onKeyDown={(event) => event.key === "Enter" && submit()}
            className="h-14 w-full rounded-2xl border-none bg-[var(--md-sys-color-surface-container-high)] px-5 text-center text-2xl tracking-[0.5em] text-[var(--md-sys-color-on-surface)] outline-none"
          />
        </div>
        <div slot="actions" className="px-6 pb-6">
          <Button
            tone="text"
            size="sm"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            {t("common.cancel")}
          </Button>
          <Button
            tone="primary"
            size="sm"
            disabled={pin.length < LENGTH || busy}
            onClick={submit}
          >
            {t(first ? "lock.confirm" : "common.next")}
          </Button>
        </div>
      </Dialog>
    </div>,
    document.body,
  );
}
