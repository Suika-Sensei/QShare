/**
 * Keeps the Android package name in step with `APP_ID` in `.env`.
 *
 * The identifier is the one thing Android remembers an app by: change it
 * and the phone treats the result as a different app - a second icon, no
 * update over the installed one, and the old data left behind. So this
 * only ever runs when `.env` really says something else, and it says out
 * loud what it did.
 *
 * Tauri writes the identifier into the generated project with dashes
 * turned into underscores (`Suika-Sensei.qshare` -> `Suika_Sensei.qshare`),
 * and that spelling is the package of the Kotlin sources, the folders they
 * sit in, the gradle namespace, the ProGuard rules and the intent actions
 * of the shortcuts. All of them are rewritten together.
 */
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  rmdirSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { ROOT } from "./env.mjs";

const APP = join(ROOT, "src-tauri", "gen", "android", "app");
const GRADLE = join(APP, "build.gradle.kts");

/** What the generated project calls itself right now */
export function currentPackage() {
  if (!existsSync(GRADLE)) return "";
  return /namespace = "([^"]+)"/.exec(readFileSync(GRADLE, "utf8"))?.[1] ?? "";
}

/** The identifier as Kotlin spells it */
export const packageOf = (identifier) => identifier.trim().replace(/-/g, "_");

const SKIP = new Set(["build", ".gradle", ".cxx", "generated"]);

function textFiles(folder, found = []) {
  for (const entry of readdirSync(folder)) {
    if (SKIP.has(entry)) continue;
    const path = join(folder, entry);
    if (statSync(path).isDirectory()) textFiles(path, found);
    else if (/\.(kts?|xml|pro|gitignore|sh|properties)$/.test(entry) || entry === ".gitignore")
      found.push(path);
  }
  return found;
}

/** Moves src/main/java/<a>/<b> to where the new package belongs */
function moveSources(from, to) {
  const java = join(APP, "src", "main", "java");
  const old = join(java, ...from.split("."));
  if (!existsSync(old)) return;
  const fresh = join(java, ...to.split("."));
  mkdirSync(dirname(fresh), { recursive: true });
  renameSync(old, fresh);
  // the folders the old package left behind, innermost first
  let empty = dirname(old);
  while (empty.startsWith(java) && empty !== java) {
    try {
      rmdirSync(empty);
    } catch {
      break; // still holds something of its own
    }
    empty = dirname(empty);
  }
}

/**
 * Returns what it changed, or "" when the project already matches.
 * Pass the identifier from `.env`, not the Kotlin spelling
 */
export function syncAndroidPackage(identifier) {
  if (!identifier || !existsSync(APP)) return "";
  const wanted = packageOf(identifier);
  const current = currentPackage();
  if (!current || current === wanted) return "";

  moveSources(current, wanted);
  for (const path of [...textFiles(APP), join(ROOT, "scripts", "patch-mainactivity.sh")]) {
    if (!existsSync(path)) continue;
    const was = readFileSync(path, "utf8");
    const now = was
      .split(current)
      .join(wanted)
      // paths spell the same package with slashes
      .split(current.replace(/\./g, "/"))
      .join(wanted.replace(/\./g, "/"));
    if (now !== was) writeFileSync(path, now);
  }
  return `${current} -> ${wanted}`;
}
