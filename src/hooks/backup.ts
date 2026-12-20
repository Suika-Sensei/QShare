import { createStore } from "@/platform";
import { giveFile } from "@/platform/files";

/** Everything a person has put into the app, as one file */
const PARTS = [
  { key: "profiles", file: "profiles.json", entry: "state" },
  { key: "networks", file: "social-networks.json", entry: "networks" },
  { key: "scans", file: "scan-history.json", entry: "entries" },
  { key: "people", file: "contacts.json", entry: "people" },
] as const;

export async function exportData() {
  const data: Record<string, unknown> = { app: "qshare", version: 1 };
  for (const { key, file, entry } of PARTS) {
    data[key] = await createStore(file).get(entry);
  }
  giveFile("qshare-backup.json", "application/json", JSON.stringify(data), true);
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === "object" && !Array.isArray(value);
const listOf = (value: unknown, keys: Record<string, string>) =>
  Array.isArray(value) &&
  value.every(
    (item) =>
      isObject(item) &&
      Object.entries(keys).every(([k, type]) => typeof item[k] === type),
  );

/**
 * Reads a backup back. Throws when it is not one. Pictures must be inside the
 * file: an address in their place would call somebody's server when shown
 */
export async function importData(text: string) {
  const data: unknown = JSON.parse(text, (key, value) =>
    ["photo", "banner", "cover"].includes(key) &&
    typeof value === "string" &&
    !value.startsWith("data:image/")
      ? ""
      : value,
  );
  if (!isObject(data) || data.app !== "qshare") throw new Error("not a backup");
  const profiles = data.profiles;
  if (
    !isObject(profiles) ||
    !listOf(profiles.list, { id: "string", name: "string", account: "object" }) ||
    !listOf(data.networks, { id: "string", value: "string" }) ||
    (data.scans !== undefined &&
      !listOf(data.scans, { text: "string", at: "number" })) ||
    (data.people !== undefined &&
      !listOf(data.people, { text: "string", at: "number" }))
  )
    throw new Error("broken backup");

  for (const { key, file, entry } of PARTS) {
    if (data[key] === undefined) continue;
    const store = createStore(file);
    await store.set(entry, data[key]);
    await store.save();
  }
  // every screen reads its data anew
  window.location.reload();
}
