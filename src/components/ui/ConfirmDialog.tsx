import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Dialog, useBack } from "material-react";
import Button from "./Button";

interface Props {
  open: boolean;
  title: string;
  text: string;
  /** Label of the button that does the dangerous thing */
  confirm: string;
  onConfirm: () => void;
  onCancel: () => void;
}

/** "Are you sure?" before something is lost */
export default function ConfirmDialog({
  open,
  title,
  text,
  confirm,
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useTranslation();
  useBack(open, onCancel);
  // Portal + z-index keep the scrim above tiles and navigation
  return createPortal(
    <div className="relative z-[2000]">
      <Dialog
        open={open}
        onClosed={onCancel}
        className="fixed inset-0 m-auto w-[min(360px,calc(100%-48px))] max-w-[min(360px,calc(100%-48px))]"
      >
        <span slot="headline" className="p-6 pb-0">
          {title}
        </span>
        <div slot="content" className="px-6 py-4">
          <p className="m-0 text-[var(--md-sys-color-on-surface-variant)]">
            {text}
          </p>
        </div>
        <div slot="actions" className="px-6 pb-6">
          <Button tone="text" size="sm" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
          <Button tone="danger" size="sm" onClick={onConfirm}>
            {confirm}
          </Button>
        </div>
      </Dialog>
    </div>,
    document.body,
  );
}
