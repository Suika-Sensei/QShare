import { useSyncExternalStore } from "react";
import { createStore } from "@/platform";
import { lockReady } from "@/hooks/useAppLock";
import type { Contact } from "@/protocol/readContacts";
import type { ShareProfile } from "@/protocol/qshareProtocol";

/** Somebody kept in the "Contacts" tab */
export interface Person {
  /** When saved, ms; also tells people apart */
  at: number;
  author?: ShareProfile;
  /** [network id, value, name][] as JSON, read back with readContacts */
  text: string;
  /** Written by the owner of the phone */
  note?: string;
  /** Labels the owner of the phone put on them, e.g. "work" */
  tags?: string[];
}

const store = createStore("contacts.json");
let people: Person[] = [];
const listeners = new Set<() => void>();

function set(next: Person[]) {
  people = next;
  listeners.forEach((listener) => listener());
}

const loaded = lockReady
  .then(() => store.get<Person[]>("people"))
  .then((saved) => saved && set(saved));
loaded.catch(console.error);

// every change waits for the saved list; if it can't be read, nothing is
// written over it
function change(edit: (list: Person[]) => Person[]) {
  return loaded.then(async () => {
    set(edit(people));
    await store.set("people", people);
    await store.save();
  });
}

const values = (text: string): string[] =>
  (JSON.parse(text) as string[][]).map(([id, value]) => `${id}:${value}`);

/**
 * The same person: the same list, or the same name and something in common.
 * Namesakes with nothing in common stay two people
 */
const same = (a: Person, b: Person) => {
  if (a.text === b.text) return true;
  const name = a.author?.name?.trim();
  if (!name || name !== b.author?.name?.trim()) return false;
  const theirs = new Set(values(b.text));
  return values(a.text).some((value) => theirs.has(value));
};

/** Saved again: the newer data replaces the old, the note and labels stay */
export function savePerson(contacts: Contact[], author?: ShareProfile) {
  const person: Person = {
    at: Date.now(),
    author,
    text: JSON.stringify(contacts.map((c) => [c.id, c.value, c.name])),
  };
  return change((list) => {
    const old = list.find((p) => same(person, p));
    return [
      { ...person, note: old?.note, tags: old?.tags },
      ...list.filter((p) => !same(person, p)),
    ];
  });
}

export const removePerson = (at: number) =>
  change((list) => list.filter((p) => p.at !== at));

export const setPersonNote = (at: number, note: string) =>
  change((list) => list.map((p) => (p.at === at ? { ...p, note } : p)));

const TAG_LIMIT = 24;

/** Puts a label on somebody or takes it off; the same label is kept once */
export const togglePersonTag = (at: number, tag: string) => {
  const label = tag.trim().slice(0, TAG_LIMIT);
  if (!label) return Promise.resolve();
  return change((list) =>
    list.map((p) => {
      if (p.at !== at) return p;
      const tags = p.tags ?? [];
      return {
        ...p,
        tags: tags.includes(label)
          ? tags.filter((t) => t !== label)
          : [...tags, label],
      };
    }),
  );
};

export const clearPeople = () => change(() => []);

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const usePeople = () => useSyncExternalStore(subscribe, () => people);
