import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  CountBadge,
  EmptyState,
  RoundButton,
  SearchField,
} from "@/components/ui";
import SegmentedButton from "@/components/SegmentedButton";
import { usePeople, type Person } from "@/hooks/useContacts";
import { useContactName } from "@/hooks/useContactName";
import { toast } from "@/hooks/toast";
import { giveFile } from "@/platform/files";
import { readContacts } from "@/protocol/readContacts";
import { vcards } from "@/protocol/vcard";
import PersonRow from "./PersonRow";
import PersonSheet from "./PersonSheet";
import { allTags } from "./TagEditor";

type Order = "recent" | "name";

/** People whose codes were scanned and kept */
export default function Contacts() {
  const { t } = useTranslation();
  const people = usePeople();
  const displayName = useContactName();
  const [search, setSearch] = useState("");
  const [order, setOrder] = useState<Order>("recent");
  const [tag, setTag] = useState<string | null>(null);
  const [openAt, setOpenAt] = useState<number | null>(null);

  const rows = people.map((person: Person) => {
    const contacts = readContacts(person.text) ?? [];
    const name =
      person.author?.name?.trim() || contacts[0]?.value || t("account.noName");
    const networks = contacts.map(displayName).join(", ");
    return { person, contacts, name, networks };
  });
  const tags = allTags(people);
  // a label taken off the last person leaves nothing selected
  const picked = tag && tags.includes(tag) ? tag : null;
  const query = search.trim().toLowerCase();
  const shown = rows
    .filter((row) => !picked || (row.person.tags ?? []).includes(picked))
    .filter((row) =>
      [
        row.name,
        row.networks,
        row.person.note ?? "",
        (row.person.tags ?? []).join(" "),
      ].some((text) => text.toLowerCase().includes(query)),
    )
    .sort((a, b) =>
      order === "name"
        ? a.name.localeCompare(b.name)
        : b.person.at - a.person.at,
    );
  const open = rows.find((row) => row.person.at === openAt);

  const exportAll = () => {
    const text = vcards(
      shown.map((row) => ({
        contacts: row.contacts,
        author: row.person.author,
        tags: row.person.tags,
      })),
    );
    if (!text) return;
    giveFile("qshare-contacts.vcf", "text/x-vcard", text, true);
    toast(t("contacts.exported", { count: shown.length }));
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col gap-4 px-4 pb-8 pt-[calc(env(safe-area-inset-top,0px)+16px)]">
        <div className="flex items-center gap-2">
          <h1 className="m-0 flex flex-1 items-center gap-2 text-[22px] font-normal text-[var(--md-sys-color-on-surface)]">
            {t("nav.contacts")}
            {people.length > 0 && <CountBadge count={people.length} />}
          </h1>
          {people.length > 0 && (
            <RoundButton
              icon="download"
              label={t("contacts.exportAll")}
              onClick={exportAll}
            />
          )}
        </div>

        {people.length === 0 ? (
          <EmptyState
            className="flex-1 items-center pb-16"
            icon="contacts"
            title={t("contacts.empty")}
            hint={t("contacts.emptyHint")}
          />
        ) : (
          <>
            <SearchField
              value={search}
              onChange={setSearch}
              label={t("contacts.search")}
            />
            <SegmentedButton
              activeId={order}
              onChange={(id) => setOrder(id as Order)}
              items={[
                { id: "recent", label: t("contacts.byRecent") },
                { id: "name", label: t("contacts.byName") },
              ]}
            />
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {tags.map((name) => (
                  <button
                    key={name}
                    type="button"
                    onClick={() => setTag(picked === name ? null : name)}
                    className={`cursor-pointer rounded-full border border-solid px-3.5 py-1 text-sm ${
                      picked === name
                        ? "border-transparent bg-[var(--md-sys-color-secondary-container)] font-medium text-[var(--md-sys-color-on-secondary-container)]"
                        : "border-[var(--md-sys-color-outline-variant)] bg-transparent text-[var(--md-sys-color-on-surface-variant)]"
                    }`}
                  >
                    {name}
                  </button>
                ))}
              </div>
            )}
            {shown.length === 0 ? (
              <EmptyState
                compact
                icon="search_off"
                title={t("contacts.noneFound")}
              />
            ) : (
              <div className="grid gap-2 lg:grid-cols-2">
                {shown.map((row, i) => (
                  <PersonRow
                    key={row.person.at}
                    name={row.name}
                    photo={row.person.author?.photo}
                    subtitle={row.person.note || row.networks}
                    delay={Math.min(i, 10) * 45}
                    onOpen={() => setOpenAt(row.person.at)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <PersonSheet
        person={open?.person ?? null}
        contacts={open?.contacts ?? []}
        onClose={() => setOpenAt(null)}
      />
    </div>
  );
}
