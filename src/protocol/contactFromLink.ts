import { getAllNetworks } from "@/components/SocialNetworkIcon";
import { readContacts, type Contact } from "./readContacts";

// networks whose value is a whole address: recognised by where it leads
const SERVICE_LINKS: [id: string, address: RegExp][] = [
  ["youtubemusic", /^music\.youtube\.com\//i],
  ["youtubeplaylist", /^((www\.|m\.)?youtube\.com|youtu\.be)\/[^#]*[?&]list=/i],
  [
    "spotifyplaylist",
    /^(open\.spotify\.com\/(intl-\w+\/)?(playlist|album|track)\/|spotify\.link\/)/i,
  ],
  [
    "soundcloudplaylist",
    /^(soundcloud\.com\/[^/]+\/sets\/|on\.soundcloud\.com\/)/i,
  ],
  ["applemusic", /^music\.apple\.com\//i],
  ["deezer", /^((www\.|link\.)?deezer\.com|deezer\.page\.link)\//i],
  ["tidal", /^(www\.|listen\.)?tidal\.com\//i],
  ["zoom", /^([\w-]+\.)?zoom\.us\//i],
  [
    "googlemaps",
    /^(maps\.app\.goo\.gl\/|maps\.google\.com\/|(www\.)?google\.com\/maps)/i,
  ],
  ["googledrive", /^(drive|docs)\.google\.com\//i],
  ["notion", /^((www\.)?notion\.so|[\w-]+\.notion\.site)\//i],
  ["stackoverflow", /^(www\.)?stackoverflow\.com\//i],
  ["monobank", /^send\.monobank\.ua\//i],
];

/**
 * A code with one plain link ("tel:+380…", "https://t.me/name") read back as
 * that contact. Null for any other text
 */
export function contactFromLink(text: string): Contact | null {
  const link = text.trim();
  if (/\s/.test(link)) return null;

  // playlists and pages of a service come first: "youtube.com/playlist" would
  // otherwise be read as a channel
  const rest = link.startsWith("https://") ? link.slice("https://".length) : "";
  let id = SERVICE_LINKS.find(([, pattern]) => pattern.test(rest))?.[0];
  let value = id ? rest : "";

  if (!id) {
    // the longest address wins: several may begin the same way
    const own = getAllNetworks()
      .filter(
        (n) =>
          n.urlPrefix &&
          n.urlPrefix !== "https://" &&
          link.startsWith(n.urlPrefix),
      )
      .sort((a, b) => b.urlPrefix!.length - a.urlPrefix!.length)[0];

    if (own) {
      id = own.id;
      value = link.slice(own.urlPrefix!.length);
    } else if (rest) {
      id = "website";
      value = rest;
    }
  }
  if (!id || !value) return null;

  // the same checks as for the contacts of a QShare code
  return readContacts(JSON.stringify([[id, value]]))?.[0] ?? null;
}
