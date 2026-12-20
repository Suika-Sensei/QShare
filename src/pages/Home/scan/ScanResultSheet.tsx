import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { BottomSheet, Icon } from "material-react";
import { toast } from "@/hooks/toast";
import { openLink } from "@/platform";
import { useContactName } from "@/hooks/useContactName";
import { SharedProfile } from "@/components/SharedProfile";
import { Button, CountBadge, Notice } from "@/components/ui";
import { readContacts } from "@/protocol/readContacts";
import { contactFromLink } from "@/protocol/contactFromLink";
import { stripMmi } from "@/protocol/normalize";
import type { ScanResult } from "@/hooks/useScanHistory";
import RawData from "./RawData";
import ScanContacts from "./ScanContacts";
import SheetActions from "./SheetActions";

/** What a scanned code holds */
export default function ScanResultSheet({
  result,
  onRescan,
  onClose,
  note,
}: {
  result: ScanResult | null;
  /** Given by the scanner; a look at an old scan has only `onClose` */
  onRescan?: () => void;
  onClose?: () => void;
  /** An old scan can carry a note: where you met */
  note?: { value: string; onChange: (value: string) => void };
}) {
  const { t } = useTranslation();
  const displayName = useContactName();

  const contacts = useMemo(() => {
    if (!result) return null;
    if (result.isShare) return readContacts(result.text);
    // one plain link is shown the same way as a list of contacts
    const contact = contactFromLink(result.text);
    return contact ? [contact] : null;
  }, [result]);

  const text = result?.text ?? "";
  // Only schemes the system opens safely: a scanned code is somebody else's text
  const trimmed = text.trim();
  const link = /^(https?:\/\/|tel:|mailto:)\S+$/i.test(trimmed)
    ? // a bare "tel:" QR could try to dial an MMI/USSD code (`*21*...#`)
      trimmed.replace(/^tel:(.*)/i, (_, rest) => "tel:" + stripMmi(rest))
    : null;

  return (
    <BottomSheet
      open={!!result}
      onClose={onClose ?? onRescan}
      height={(contacts?.length ?? 0) > 3 ? "full" : "auto"}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <Icon
            name="qr_code_2"
            filled
            size={32}
            className="text-[var(--md-sys-color-primary)]"
          />
          <h3 className="m-0 text-[22px] font-medium text-[var(--md-sys-color-on-surface)]">
            {contacts ? t("scan.contacts") : t("scan.result")}
          </h3>
          {contacts && <CountBadge count={contacts.length} />}
        </div>

        {note && (
          <input
            value={note.value}
            maxLength={120}
            placeholder={t("history.note")}
            onChange={(event) => note.onChange(event.target.value)}
            className="h-12 w-full shrink-0 rounded-full border-none bg-[var(--md-sys-color-surface-container-high)] px-5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
          />
        )}

        {__DEBUG__ && result && <RawData result={result} />}

        {contacts ? (
          <>
            {result?.notice && <Notice>{t(`scan.${result.notice}`)}</Notice>}
            <SharedProfile profile={result?.author} />
            <ScanContacts
              contacts={contacts}
              author={result?.author}
              displayName={displayName}
              onRescan={onRescan}
            />
          </>
        ) : (
          <>
            <p className="m-0 break-all rounded-3xl bg-[var(--md-sys-color-surface-container-high)] p-4 text-sm leading-6 text-[var(--md-sys-color-on-surface)]">
              {text}
            </p>
            {link && (
              <Button
                icon="open_in_new"
                onClick={() =>
                  openLink(link).catch(() => toast(t("scan.openFailed")))
                }
              >
                {t("scan.open")}
              </Button>
            )}
            <SheetActions>
              {onRescan && (
                <Button
                  tone="neutral"
                  icon="refresh"
                  className="flex-1"
                  onClick={onRescan}
                >
                  {t("scan.again")}
                </Button>
              )}
              <Button
                tone={link ? "neutral" : "primary"}
                icon="content_copy"
                className="flex-1"
                onClick={() =>
                  navigator.clipboard
                    .writeText(text)
                    .then(() => toast(t("common.copied")))
                }
              >
                {t("scan.copy")}
              </Button>
            </SheetActions>
          </>
        )}
      </div>
    </BottomSheet>
  );
}
