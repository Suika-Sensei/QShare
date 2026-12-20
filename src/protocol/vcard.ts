import { linkOf } from "./linkOf";
import { stripMmi } from "./normalize";
import type { Contact } from "./readContacts";
import type { ShareProfile } from "./qshareProtocol";

// everything here came from a scanned code: no value may start a line of its own
const escape = (text: string) =>
  text.replace(/\\/g, "\\\\").replace(/[;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** A contact card (vCard 3.0) the phone book can read */
export function vcard(
  contacts: Contact[],
  author?: ShareProfile,
  /** Labels the owner of the phone put on them; kept as groups */
  tags: string[] = [],
): string {
  const name = author?.name?.trim() || "QShare";
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:;${escape(name)};;;`,
    `FN:${escape(name)}`,
  ];
  if (author?.company) lines.push(`ORG:${escape(author.company)}`);
  if (author?.role) lines.push(`TITLE:${escape(author.role)}`);
  if (author?.city) lines.push(`ADR:;;;${escape(author.city)};;;`);

  const notes = author?.about ? [author.about] : [];
  for (const { id, name: label, value, urlPrefix } of contacts) {
    if (!value) continue;
    if (id === "number") lines.push(`TEL;TYPE=CELL:${escape(stripMmi(value))}`);
    else if (urlPrefix === "mailto:") lines.push(`EMAIL:${escape(value)}`);
    else if (urlPrefix) lines.push(`URL:${escape(linkOf(id, value))}`);
    else notes.push(`${label}: ${value}`);
  }
  if (notes.length) lines.push(`NOTE:${escape(notes.join("\n"))}`);
  if (tags.length) lines.push(`CATEGORIES:${tags.map(escape).join(",")}`);
  lines.push("END:VCARD");
  return lines.join("\r\n") + "\r\n";
}

/** Everybody in one file: the phone book reads the cards one after another */
export const vcards = (
  people: { contacts: Contact[]; author?: ShareProfile; tags?: string[] }[],
): string =>
  people
    .filter((person) => person.contacts.length)
    .map((person) => vcard(person.contacts, person.author, person.tags))
    .join("");
