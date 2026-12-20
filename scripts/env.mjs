/**
 * The one settings file, read the same way by every build step.
 *
 * `.env` holds everything about this copy of QShare that is not code;
 * `.env.local` may override a line or two on a single machine. Vite reads
 * the VITE_ lines itself, Gradle and the signing script read the rest
 * through here, so there is no second place to keep them in step.
 */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

function parse(file) {
  if (!existsSync(file)) return {};
  const values = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const match = /^\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*)$/i.exec(line);
    if (!match) continue; // comments and blank lines
    values[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
  }
  return values;
}

/** `.env`, then `.env.local` and the real environment on top of it */
export function env() {
  const values = {
    ...parse(join(ROOT, ".env")),
    ...parse(join(ROOT, ".env.local")),
  };
  for (const key of Object.keys(values)) {
    if (process.env[key]) values[key] = process.env[key];
  }
  return values;
}

/**
 * The number Android counts builds with. APP_BUILD when it is set,
 * otherwise worked out from the version the way Tauri itself does it, so
 * the two agree whichever end a build comes from
 */
export function buildNumber(values = env()) {
  const given = Number(values.APP_BUILD);
  if (Number.isInteger(given) && given > 0) return given;
  const [major = 0, minor = 0, patch = 0] = (values.APP_VERSION || "0.0.1")
    .split(".")
    .map(Number);
  return major * 1000000 + minor * 1000 + patch;
}

/** The address with exactly one slash at the end, or "" */
export function origin(value) {
  const address = (value || "").trim();
  return address ? address.replace(/\/+$/, "") + "/" : "";
}
