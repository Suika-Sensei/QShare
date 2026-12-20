import { useState } from "react";
import { createPortal } from "react-dom";
import { useTranslation } from "react-i18next";
import { Icon, useBack } from "material-react";
import {
  PROFILE_ICONS,
  createProfile,
  deleteProfile,
  renameProfile,
  setActiveProfile,
  useProfiles,
  type ProfileEntry,
} from "@/hooks/useProfiles";
import { Button } from "@/components/ui";

type Sheet = { type: "edit"; id: string } | null;

const CHIP =
  "flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-none text-xs font-medium transition-[background-color,color,transform,padding] duration-200 active:scale-90";

/** The profiles as chips: tap to switch, tap the active one to edit it */
export default function ProfileSwitcher() {
  const { t } = useTranslation();
  const { list, activeId } = useProfiles();
  const [sheet, setSheet] = useState<Sheet>(null);
  useBack(!!sheet, () => setSheet(null));

  const label = (p: ProfileEntry) =>
    p.name.trim() ||
    (p.kind === "payment" ? t("profiles.payment") : t("profiles.personal"));

  const open = (p: ProfileEntry) => {
    if (p.id === activeId) {
      setSheet({ type: "edit", id: p.id });
      return;
    }
    setActiveProfile(p.id);
  };

  return (
    <>
      <div className="flex w-full items-center justify-center gap-1.5 overflow-x-auto px-4 py-0.5">
        {list.map((p, i) => {
          const active = p.id === activeId;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={active}
              onClick={() => open(p)}
              style={{ animationDelay: `${i * 60}ms` }}
              title={label(p)}
              aria-label={label(p)}
              className={`${CHIP} animate-[pop-in_350ms_cubic-bezier(0.2,0,0,1.6)_backwards] ${
                active
                  ? "bg-[var(--md-sys-color-primary)] px-3.5 text-(--md-sys-color-on-primary)"
                  : "w-8 justify-center bg-[var(--md-sys-color-surface-container-high)] px-0 text-[var(--md-sys-color-on-surface-variant)]"
              }`}
            >
              <Icon name={p.icon} size={16} filled={active} />
              {active && <span className="max-w-28 truncate">{label(p)}</span>}
            </button>
          );
        })}
        <button
          type="button"
          aria-label={t("profiles.add")}
          title={t("profiles.add")}
          onClick={() => createProfile("normal", "")}
          className={`${CHIP} w-8 justify-center bg-transparent px-0 text-[var(--md-sys-color-on-surface-variant)]`}
        >
          <Icon name="add" size={18} />
        </button>
      </div>

      {sheet &&
        createPortal(
          <div
            className="fixed inset-0 z-[2100] flex items-end justify-center bg-black/40 p-3 sm:items-center"
            onClick={(event) => {
              event.stopPropagation();
              if (event.target === event.currentTarget) setSheet(null);
            }}
          >
            <div
              data-glass="sheet"
              role="dialog"
              aria-modal="true"
              onKeyDown={(event) => event.key === "Escape" && setSheet(null)}
              className="w-full max-w-sm animate-[card-rise_300ms_cubic-bezier(0.2,0,0,1.2)_backwards] rounded-[28px] bg-[var(--md-sys-color-surface-container-high)] p-5 text-[var(--md-sys-color-on-surface)] shadow-2xl"
            >
              <EditSheet
                profile={list.find((p) => p.id === sheet.id)}
                canDelete={list.length > 1}
                label={label}
                onClose={() => setSheet(null)}
              />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function EditSheet({
  profile,
  canDelete,
  label,
  onClose,
}: {
  profile?: ProfileEntry;
  canDelete: boolean;
  label: (p: ProfileEntry) => string;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [name, setName] = useState(profile?.name ?? "");
  const [icon, setIcon] = useState(profile?.icon ?? "person");
  const [sure, setSure] = useState(false);
  if (!profile) return null;

  const done = () => {
    renameProfile(profile.id, name.trim(), icon);
    onClose();
  };

  return (
    <div className="flex flex-col gap-4">
      <h3 className="m-0 text-xl font-medium">{t("profiles.edit")}</h3>
      <input
        autoFocus
        value={name}
        maxLength={24}
        placeholder={label(profile)}
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => event.key === "Enter" && done()}
        className="h-14 w-full rounded-xl border border-solid border-[var(--md-sys-color-outline)] bg-transparent px-4 text-base text-[var(--md-sys-color-on-surface)] outline-none focus:border-[var(--md-sys-color-primary)]"
      />
      <div className="grid grid-cols-5 gap-2">
        {PROFILE_ICONS.map((name) => (
          <button
            key={name}
            type="button"
            aria-label={name}
            aria-pressed={icon === name}
            onClick={() => setIcon(name)}
            className={`flex h-11 cursor-pointer items-center justify-center rounded-2xl border-none transition-[background-color,transform] duration-150 active:scale-90 ${
              icon === name
                ? "bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)"
                : "bg-[var(--md-sys-color-surface-container-highest)] text-[var(--md-sys-color-on-surface-variant)]"
            }`}
          >
            <Icon name={name} size={22} />
          </button>
        ))}
      </div>
      {!canDelete && (
        <p className="m-0 text-xs text-[var(--md-sys-color-on-surface-variant)]">
          {t("profiles.lastOne")}
        </p>
      )}
      <div className="flex items-center justify-between gap-2">
        <Button
          tone={sure ? "danger" : "dangerText"}
          size="sm"
          icon="delete"
          disabled={!canDelete}
          title={canDelete ? undefined : t("profiles.lastOne")}
          onClick={() => {
            // a second tap confirms
            if (!sure) return setSure(true);
            deleteProfile(profile.id);
            onClose();
          }}
        >
          {sure ? t("profiles.sure") : t("profiles.delete")}
        </Button>
        <Button size="sm" onClick={done}>
          {t("profiles.done")}
        </Button>
      </div>
    </div>
  );
}
