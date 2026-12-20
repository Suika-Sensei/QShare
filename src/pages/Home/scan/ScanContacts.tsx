import { useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "@/hooks/toast";
import { linkOf } from "@/protocol/linkOf";
import type { Contact } from "@/protocol/readContacts";
import { Button, SearchField } from "@/components/ui";
import type { ShareProfile } from "@/protocol/qshareProtocol";
import ContactList from "@/components/ContactList";
import ContactActions from "@/components/ContactList/ContactActions";
import { savePerson } from "@/hooks/useContacts";
import SheetActions from "./SheetActions";

/** A shorter list is seen at once, searching it is pointless */
const SEARCH_FROM = 9;

interface Props {
  contacts: Contact[];
  author?: ShareProfile;
  displayName: (contact: Contact) => string;
  /** Absent when an old scan is looked at */
  onRescan?: () => void;
}

/** The contacts of a scanned code, grouped the same way as "My Networks" */
export default function ScanContacts({
  contacts,
  author,
  displayName,
  onRescan,
}: Props) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");

  const copy = (text: string) =>
    navigator.clipboard.writeText(text).then(() => toast(t("common.copied")));

  const query = search.trim().toLowerCase();
  const shown = contacts.filter((contact) =>
    [displayName(contact), contact.value].some((text) =>
      text.toLowerCase().includes(query),
    ),
  );

  return (
    <div className="flex flex-col gap-3">
      {/* always the whole list, whatever the search shows */}
      <ContactActions
        contacts={contacts}
        author={author}
        displayName={displayName}
        onSave={() => savePerson(contacts, author)}
      />

      {contacts.length >= SEARCH_FROM && (
        <SearchField value={search} onChange={setSearch} />
      )}

      {shown.length === 0 && (
        <p className="m-0 py-4 text-center text-sm text-[var(--md-sys-color-on-surface-variant)]">
          {t("networks.noneFound")}
        </p>
      )}

      <ContactList contacts={shown} displayName={displayName} />

      {/* stays under the thumb however long the list is */}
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
          icon="content_copy"
          className="flex-1"
          onClick={() =>
            copy(
              contacts
                .map(
                  (c) =>
                    `${displayName(c)}: ${linkOf(c.id, c.value) || c.value}`,
                )
                .join("\n"),
            )
          }
        >
          {t("share.copyAll")}
        </Button>
      </SheetActions>
    </div>
  );
}
