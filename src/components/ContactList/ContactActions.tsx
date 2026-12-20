import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/hooks/toast";
import { giveFile, shareText } from "@/platform/files";
import { linkOf } from "@/protocol/linkOf";
import { vcard } from "@/protocol/vcard";
import type { Contact } from "@/protocol/readContacts";
import type { ShareProfile } from "@/protocol/qshareProtocol";
import { Button } from "@/components/ui";

interface Props {
  contacts: Contact[];
  displayName: (contact: Contact) => string;
  /** Who shared them */
  author?: ShareProfile;
  /** Labels the owner of the phone put on them; kept in the contact file */
  tags?: string[];
  /**
   * Keeps them in the app. Without it (the website, a person already kept) the
   * button makes a contact file for the phone book
   */
  onSave?: () => Promise<unknown>;
}

/** "Save" and "Share" for somebody's whole list */
export default function ContactActions({
  contacts,
  displayName,
  author,
  tags,
  onSave,
}: Props) {
  const { t } = useTranslation();
  const [saved, setSaved] = useState(false);
  if (!contacts.length) return null;

  const save = () => {
    if (!onSave) {
      giveFile("contact.vcf", "text/x-vcard", vcard(contacts, author, tags));
      return;
    }
    onSave().then(
      () => {
        setSaved(true);
        toast(t("contacts.saved"));
      },
      () => toast(t("backup.failed")),
    );
  };

  return (
    <div className="flex gap-3">
      <Button
        tone="neutral"
        size="sm"
        icon={saved ? "check" : onSave ? "person_add" : "contact_phone"}
        className="flex-1"
        onClick={save}
      >
        {t(
          saved
            ? "contacts.saved"
            : onSave
              ? "contacts.save"
              : "contacts.toPhone",
        )}
      </Button>
      <Button
        tone="neutral"
        size="sm"
        icon="share"
        className="flex-1"
        onClick={() =>
          shareText(
            contacts
              .map(
                (c) => `${displayName(c)}: ${linkOf(c.id, c.value) || c.value}`,
              )
              .join("\n"),
          ).then((shared) => !shared && toast(t("common.copied")))
        }
      >
        {t("contacts.share")}
      </Button>
    </div>
  );
}
