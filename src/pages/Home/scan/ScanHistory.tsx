import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon, SideSheet } from "material-react";
import {
  Avatar,
  Button,
  ConfirmDialog,
  CountBadge,
  RoundButton,
  EmptyState,
} from "@/components/ui";
import {
  clearScans,
  removeScan,
  setNote,
  useScanHistory,
  type ScanEntry,
} from "@/hooks/useScanHistory";
import { getNetworkById } from "@/components/SocialNetworkIcon";
import { BrandGlyph, brandOf } from "@/components/SocialNetworkIcon/brand";
import { useNetworkName } from "@/i18n/useNetworkName";
import { readContacts } from "@/protocol/readContacts";
import { contactFromLink } from "@/protocol/contactFromLink";
import ScanResultSheet from "./ScanResultSheet";

/** A button with everything scanned so far, in a panel on the right */
export default function ScanHistory() {
  const { t } = useTranslation();
  const history = useScanHistory();
  const [open, setOpen] = useState(false);
  const [shown, setShown] = useState<ScanEntry | null>(null);
  const [sure, setSure] = useState(false);

  return (
    <>
      <RoundButton
        icon="history"
        label={t("history.title")}
        tone="surface"
        size="lg"
        className="bg-[var(--md-sys-color-surface-container-high)]! shadow-md"
        onClick={() => setOpen(true)}
      />

      <SideSheet
        open={open}
        onClose={() => setOpen(false)}
        side="right"
        width="min(88vw, 420px)"
      >
        <div className="mb-4 flex items-center gap-2">
          <h2 className="m-0 text-[22px] font-normal text-[var(--md-sys-color-on-surface)]">
            {t("history.title")}
          </h2>
          {history.length > 0 && <CountBadge count={history.length} />}
          <RoundButton
            icon="close"
            label={t("common.close")}
            className="ml-auto"
            onClick={() => setOpen(false)}
          />
        </div>

        {history.length === 0 ? (
          <EmptyState compact className="py-10" icon="history" title={t("history.empty")} />
        ) : (
          <div className="flex flex-col gap-2">
            {history.map((entry, i) => (
              <Row
                key={entry.at}
                entry={entry}
                delay={Math.min(i, 10) * 45}
                onOpen={() => {
                  setOpen(false);
                  setShown(entry);
                }}
              />
            ))}
            <Button
              tone="dangerSoft"
              icon="delete_sweep"
              className="mt-2"
              onClick={() => setSure(true)}
            >
              {t("history.clear")}
            </Button>
          </div>
        )}
      </SideSheet>

      <ConfirmDialog
        open={sure}
        title={t("history.clearTitle")}
        text={t("history.clearText")}
        confirm={t("history.clear")}
        onCancel={() => setSure(false)}
        onConfirm={() => {
          clearScans();
          setSure(false);
        }}
      />

      {/* closing it leads back to the list */}
      <ScanResultSheet
        result={shown}
        note={
          shown
            ? {
                value: history.find((e) => e.at === shown.at)?.note ?? "",
                onChange: (note) => setNote(shown.at, note),
              }
            : undefined
        }
        onClose={() => {
          setShown(null);
          setOpen(true);
        }}
      />
    </>
  );
}

function Row({
  entry,
  delay,
  onOpen,
}: {
  entry: ScanEntry;
  delay: number;
  onOpen: () => void;
}) {
  const { t, i18n } = useTranslation();
  const networkName = useNetworkName();
  const link = entry.isShare ? null : contactFromLink(entry.text);
  const contacts = entry.isShare
    ? readContacts(entry.text)
    : link
      ? [link]
      : [];
  const first = contacts?.[0];
  const config = first && getNetworkById(first.id);
  const brand = first && brandOf(first.id);
  const names = (contacts ?? [])
    .map((c) => {
      const known = getNetworkById(c.id);
      return known && c.name === known.name ? networkName(known) : c.name;
    })
    .join(", ");
  const title =
    entry.author?.name?.trim() ||
    (contacts?.length === 1 ? first!.value : names) ||
    entry.text;

  return (
    <div
      style={{ animationDelay: `${delay}ms` }}
      className="flex animate-[slide-in-right_350ms_cubic-bezier(0.2,0,0,1.1)_backwards] items-center gap-1 rounded-3xl bg-[var(--md-sys-color-surface-container-high)] pr-2"
    >
      <button
        type="button"
        onClick={onOpen}
        className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-3xl border-none bg-transparent p-3 text-left text-[var(--md-sys-color-on-surface)] transition-transform duration-150 active:scale-[0.97]"
      >
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)]"
          style={config ? { background: brand!.fill } : undefined}
        >
          {entry.author?.photo || entry.author?.name?.trim() ? (
            // the face of who shared the code, or the first letter of the name
            <Avatar
              photo={entry.author.photo ?? ""}
              name={entry.author.name ?? ""}
              size={44}
            />
          ) : config ? (
            <BrandGlyph
              id={first!.id}
              color={brand!.glyph}
              stroke={brand!.stroke}
            />
          ) : (
            <Icon name="qr_code_2" />
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{title}</span>
          <span className="block truncate text-xs text-[var(--md-sys-color-on-surface-variant)]">
            {new Date(entry.at).toLocaleString(i18n.language, {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
            {names && ` · ${names}`}
          </span>
          {entry.note && (
            <span className="block truncate text-xs text-[var(--md-sys-color-primary)]">
              {entry.note}
            </span>
          )}
        </span>
      </button>
      <RoundButton
        icon="close"
        size="sm"
        label={t("common.delete")}
        onClick={() => removeScan(entry.at)}
      />
    </div>
  );
}
