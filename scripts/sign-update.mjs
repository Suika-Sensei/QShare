#!/usr/bin/env node
/**
 * Puts a release on the website.
 *
 * The phone trusts one Ed25519 key, compiled into it
 * (`src-tauri/plugins/tauri-plugin-qshare-update/android/src/main/java/UpdateSource.kt`).
 * This script holds the other half of that key and signs the manifest the
 * phone reads, so nobody who takes over the website can push an APK of
 * their own.
 *
 *   npm run sign:update -- keygen
 *       Makes the key pair once. The private half goes to
 *       `update-key.pem` (never commit it, never put it on the server),
 *       the public half is printed for UpdateSource.kt.
 *
 *   npm run sign:update -- sign <app.apk> [--version 1.4.0] [--code 14] \
 *       [--notes notes-en.md] [--notes-uk notes-uk.md] [--url …] \
 *       [--out public/update] [--key update-key.pem]
 *       The version and the build number come from .env; name them only to
 *       sign a release other than the current one.
 *       Writes `android.json` and `android.json.sig` next to each other.
 *
 * Upload all three files (the APK and the two manifest files) to
 * `https://qshare.app/update/`. The phone checks the signature first and
 * the APK's SHA-256 after downloading; either one failing means the
 * update is simply not offered.
 */
import { createHash, generateKeyPairSync, sign } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { basename, join } from "node:path";
import { buildNumber, env, origin } from "./env.mjs";

// the same `.env` the app is built from, so a release can never be signed
// for an address the phone does not accept
const settings = env();
const DEFAULT_ORIGIN = origin(settings.UPDATE_URL);
const KEY_FILE = "update-key.pem";

function flag(name, fallback) {
  const at = process.argv.indexOf(`--${name}`);
  return at === -1 ? fallback : process.argv[at + 1];
}

function keygen() {
  if (existsSync(KEY_FILE)) {
    console.error(
      `${KEY_FILE} is already here. Delete it by hand if you really mean to\n` +
        "replace the key - every phone with the old key will stop seeing updates.",
    );
    process.exit(1);
  }
  const { privateKey, publicKey } = generateKeyPairSync("ed25519");
  writeFileSync(
    KEY_FILE,
    privateKey.export({ type: "pkcs8", format: "pem" }),
    { mode: 0o600 },
  );
  // raw 32 bytes out of the DER wrapper: that is what the phone compares against
  const raw = publicKey.export({ type: "spki", format: "der" }).subarray(-32);
  console.log(`Private key: ${KEY_FILE} (keep it off the server and out of git)`);
  console.log("\nPut this in .env as UPDATE_PUBLIC_KEY:\n");
  console.log(`  ${raw.toString("base64")}\n`);
}

function signRelease() {
  const apk = process.argv[3];
  if (!apk || apk.startsWith("--")) {
    console.error("Which APK? npm run sign:update -- sign <app.apk> …");
    process.exit(1);
  }
  // the version and the build number of this very build, unless the
  // release being signed is an older one
  const version = flag("version", settings.APP_VERSION);
  const code = Number(flag("code", buildNumber(settings)));
  if (!version || !Number.isInteger(code)) {
    console.error(
      "No version to sign: set APP_VERSION in .env, or pass --version 1.4.0 --code 14",
    );
    process.exit(1);
  }

  if (!DEFAULT_ORIGIN) {
    console.error("UPDATE_URL is empty in .env: there is nowhere to publish to");
    process.exit(1);
  }

  const bytes = readFileSync(apk);
  // the phone picks the notes in its own language and falls back to "en",
  // so they are written as { "uk": "…", "en": "…" }
  const notes = {};
  for (let at = 0; at < process.argv.length; at += 1) {
    const match = /^--notes(?:-([a-z]{2}))?$/.exec(process.argv[at]);
    if (match) notes[match[1] ?? "en"] = readFileSync(process.argv[at + 1], "utf8").trim();
  }

  const manifest = {
    version,
    versionCode: code,
    url: flag("url", DEFAULT_ORIGIN + basename(apk)),
    sha256: createHash("sha256").update(bytes).digest("hex"),
    size: bytes.length,
    minSdk: Number(flag("min-sdk", settings.ANDROID_MIN_SDK || 24)),
    notes,
  };
  if (!manifest.url.startsWith(DEFAULT_ORIGIN)) {
    // the phone refuses anything outside its own origin anyway
    console.error(`--url has to start with ${DEFAULT_ORIGIN}`);
    process.exit(1);
  }

  const keyFile = flag("key", KEY_FILE);
  if (!existsSync(keyFile)) {
    console.error(`No ${keyFile}. Run: npm run sign:update -- keygen`);
    process.exit(1);
  }

  // the signature covers the exact bytes the phone downloads, so the
  // manifest is written first and signed as it stands
  const json = JSON.stringify(manifest, null, 2) + "\n";
  const signature = sign(null, Buffer.from(json), readFileSync(keyFile, "utf8"));

  const out = flag("out", join("public", "update"));
  mkdirSync(out, { recursive: true });
  writeFileSync(join(out, "android.json"), json);
  writeFileSync(join(out, "android.json.sig"), signature.toString("base64"));

  console.log(`${join(out, "android.json")}  (${manifest.size} bytes of APK)`);
  console.log(`${join(out, "android.json.sig")}`);
  console.log(`\nUpload both, and the APK itself as ${manifest.url}`);
}

const command = process.argv[2];
if (command === "keygen") keygen();
else if (command === "sign") signRelease();
else {
  console.log(readFileSync(new URL(import.meta.url), "utf8").split("*/")[0]);
  process.exit(command ? 1 : 0);
}
