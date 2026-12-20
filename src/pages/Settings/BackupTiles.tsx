import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ConfirmDialog } from "@/components/ui";
import { exportData, importData } from "@/hooks/backup";
import { toast } from "@/hooks/toast";
import SettingsTile from "./SettingsTile";

/** Saving everything to a file and bringing it back */
export default function BackupTiles() {
  const { t } = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [picked, setPicked] = useState<File | null>(null);
  const failed = () => toast(t("backup.failed"));

  return (
    <>
      <SettingsTile
        icon="upload"
        title={t("backup.export")}
        hint={t("backup.exportHint")}
        onClick={() => exportData().catch(failed)}
      />
      <SettingsTile
        icon="download"
        title={t("backup.import")}
        hint={t("backup.importHint")}
        onClick={() => input.current?.click()}
      />
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          setPicked(event.target.files?.[0] ?? null);
          event.target.value = "";
        }}
      />
      <ConfirmDialog
        open={!!picked}
        title={t("backup.replaceTitle")}
        text={t("backup.replaceText")}
        confirm={t("backup.replace")}
        onCancel={() => setPicked(null)}
        onConfirm={() => {
          const file = picked!;
          setPicked(null);
          file.text().then(importData).catch(failed);
        }}
      />
    </>
  );
}
