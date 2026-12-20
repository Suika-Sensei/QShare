import { useState } from "react";
import { useTranslation } from "react-i18next";
import { BottomSheet } from "material-react";
import ContactList from "@/components/ContactList";
import ContactActions from "@/components/ContactList/ContactActions";
import { SharedProfile } from "@/components/SharedProfile";
import { Button, ConfirmDialog } from "@/components/ui";
import { removePerson, setPersonNote, type Person } from "@/hooks/useContacts";
import { useContactName } from "@/hooks/useContactName";
import type { Contact } from "@/protocol/readContacts";
import TagEditor from "./TagEditor";

/** Everything about one kept person */
export default function PersonSheet({
  person,
  contacts,
  onClose,
}: {
  person: Person | null;
  contacts: Contact[];
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const displayName = useContactName();
  const [sure, setSure] = useState(false);

  return (
    <>
      <BottomSheet open={!!person} onClose={onClose} height="full">
        {person && (
          <div className="flex flex-col gap-4">
            <SharedProfile profile={person.author} />
            <input
              value={person.note ?? ""}
              maxLength={120}
              placeholder={t("history.note")}
              onChange={(event) =>
                setPersonNote(person.at, event.target.value)
              }
              className="h-12 w-full shrink-0 rounded-full border-none bg-[var(--md-sys-color-surface-container-high)] px-5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
            />
            <TagEditor person={person} />
            <ContactActions
              contacts={contacts}
              author={person.author}
              tags={person.tags}
              displayName={displayName}
            />
            <ContactList contacts={contacts} displayName={displayName} />
            <Button
              tone="dangerSoft"
              icon="person_remove"
              className="shrink-0"
              onClick={() => setSure(true)}
            >
              {t("contacts.remove")}
            </Button>
          </div>
        )}
      </BottomSheet>
      <ConfirmDialog
        open={sure}
        title={t("contacts.removeTitle")}
        text={t("contacts.removeText")}
        confirm={t("common.delete")}
        onCancel={() => setSure(false)}
        onConfirm={() => {
          setSure(false);
          if (person) removePerson(person.at);
          onClose();
        }}
      />
    </>
  );
}
