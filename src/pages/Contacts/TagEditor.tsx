import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import { togglePersonTag, usePeople, type Person } from "@/hooks/useContacts";

/** Every label used anywhere, so the same ones are reused instead of retyped */
export const allTags = (people: Person[]): string[] => [
  ...new Set(people.flatMap((person) => person.tags ?? [])),
];

/** The labels on one person, plus the ones used on somebody else */
export default function TagEditor({ person }: { person: Person }) {
  const { t } = useTranslation();
  const people = usePeople();
  const [adding, setAdding] = useState("");
  const mine = person.tags ?? [];
  const others = allTags(people).filter((tag) => !mine.includes(tag));

  const add = () => {
    const tag = adding.trim();
    if (!tag) return;
    setAdding("");
    if (!mine.includes(tag)) togglePersonTag(person.at, tag);
  };

  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2">
      {mine.map((tag) => (
        <button
          key={tag}
          type="button"
          onClick={() => togglePersonTag(person.at, tag)}
          className="flex cursor-pointer items-center gap-1 rounded-full border-none bg-[var(--md-sys-color-primary-container)] py-1 pl-3.5 pr-2.5 text-sm font-medium text-[var(--md-sys-color-on-primary-container)]"
        >
          {tag}
          <Icon name="close" size={14} />
        </button>
      ))}
      {others.map((tag) => (
        <button
          key={tag}
          type="button"
          onClick={() => togglePersonTag(person.at, tag)}
          className="cursor-pointer rounded-full border border-solid border-[var(--md-sys-color-outline-variant)] bg-transparent px-3.5 py-1 text-sm text-[var(--md-sys-color-on-surface-variant)]"
        >
          {tag}
        </button>
      ))}
      <span className="flex items-center rounded-full bg-[var(--md-sys-color-surface-container-high)] pr-1">
        <input
          value={adding}
          maxLength={24}
          placeholder={t("contacts.addTag")}
          onChange={(event) => setAdding(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && add()}
          onBlur={add}
          className="h-8 w-28 border-none bg-transparent px-3.5 text-sm text-[var(--md-sys-color-on-surface)] outline-none"
        />
        <Icon
          name="add"
          size={16}
          className="text-[var(--md-sys-color-on-surface-variant)]"
        />
      </span>
    </div>
  );
}
