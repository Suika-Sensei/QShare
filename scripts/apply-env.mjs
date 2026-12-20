#!/usr/bin/env node
/**
 * Carries `.env` into the places a build cannot read it from.
 *
 * Vite reads the VITE_ lines on its own, and Gradle reads the rest
 * straight out of the file, but the Tauri config is plain JSON: the app's
 * name, the window title and the hosts the webview is allowed to talk to
 * have to be written into it. Runs before `npm run dev` and
 * `npm run build`, and only writes when something actually changed, so an
 * untouched `.env` leaves no diff behind.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildNumber, env, origin, ROOT } from "./env.mjs";
import { syncAndroidPackage } from "./android-package.mjs";

const CONFIG = join(ROOT, "src-tauri", "tauri.conf.json");
const settings = env();

/** Writes the file only when it really changed, so an untouched .env leaves no diff */
function put(path, text, was) {
  if (text === was) return false;
  writeFileSync(path, text);
  console.log(`apply-env: ${path.slice(ROOT.length + 1)} updated`);
  return true;
}

// How far back and forward the Android builds go. The app module and our
// own plugins have to agree, or Gradle refuses to put them together
const sdk = {
  compile: Number(settings.ANDROID_COMPILE_SDK || 36),
  target: Number(settings.ANDROID_TARGET_SDK || 36),
  min: Number(settings.ANDROID_MIN_SDK || 24),
};
if (sdk.min < 24 || sdk.compile < sdk.target || sdk.target < sdk.min) {
  console.error(
    "apply-env: the SDK levels do not hold together - 24 <= ANDROID_MIN_SDK" +
      " <= ANDROID_TARGET_SDK <= ANDROID_COMPILE_SDK",
  );
  process.exit(1);
}

const gradleFiles = [
  join(ROOT, "src-tauri", "gen", "android", "app", "build.gradle.kts"),
  ...["nfc", "ble", "update"].map((plugin) =>
    join(
      ROOT,
      "src-tauri",
      "plugins",
      `tauri-plugin-qshare-${plugin}`,
      "android",
      "build.gradle.kts",
    ),
  ),
];
for (const path of gradleFiles) {
  if (!existsSync(path)) continue;
  const was = readFileSync(path, "utf8");
  put(
    path,
    was
      .replace(/compileSdk = \d+/, `compileSdk = ${sdk.compile}`)
      .replace(/minSdk = \d+/, `minSdk = ${sdk.min}`)
      .replace(/targetSdk = \d+/, `targetSdk = ${sdk.target}`),
    was,
  );
}

const version = (settings.APP_VERSION || "0.0.1").trim();
const build = buildNumber(settings);
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`apply-env: APP_VERSION must look like 1.4.0, not "${version}"`);
  process.exit(1);
}

// package.json is where `npm run build` reads the version the app shows,
// and the Rust crate has to agree or the Android build picks the other one
const packageFile = join(ROOT, "package.json");
const packageWas = readFileSync(packageFile, "utf8");
put(
  packageFile,
  packageWas.replace(/("version":\s*)"[^"]*"/, `$1"${version}"`),
  packageWas,
);

const cargoFile = join(ROOT, "src-tauri", "Cargo.toml");
const cargoWas = readFileSync(cargoFile, "utf8");
put(
  cargoFile,
  cargoWas.replace(/^version = "[^"]*"/m, `version = "${version}"`),
  cargoWas,
);

/** Just the `https://host` of an address, for the content security policy */
function host(address) {
  try {
    return address ? new URL(address).origin : "";
  } catch {
    console.warn(`apply-env: ${address} is not an address, ignoring it`);
    return "";
  }
}

const config = JSON.parse(readFileSync(CONFIG, "utf8"));
const before = JSON.stringify(config);

const identifier = (settings.APP_ID || config.identifier).trim();
if (!/^[A-Za-z][\w-]*(\.[A-Za-z][\w-]*)+$/.test(identifier)) {
  console.error(`apply-env: APP_ID must look like com.example.app, not "${identifier}"`);
  process.exit(1);
}
config.identifier = identifier;
// the generated Android project spells the same thing in its folders,
// its gradle namespace and its intent actions
const renamed = syncAndroidPackage(identifier);
if (renamed) console.log(`apply-env: Android package renamed, ${renamed}`);

const name = settings.VITE_APP_NAME || "QShare";
config.app.windows[0].title = name;
config.version = version;
// Tauri would work the build number out of the version itself; saying it
// here lets APP_BUILD raise it without touching the version people see
config.bundle = { ...config.bundle, android: { versionCode: build } };

// the webview fetches the catalogue of networks, and nothing else off-site.
// (Updates are downloaded by the Android side, outside the policy)
const allowed = [
  ...new Set(
    [host(settings.VITE_CATALOGUE_URL), host(settings.VITE_SHARE_URL)].filter(
      Boolean,
    ),
  ),
];
const csp = config.app.security.csp.replace(
  /connect-src [^;]*/,
  () =>
    `connect-src 'self' data: blob: ipc: http://ipc.localhost${allowed.map((site) => ` ${site}`).join("")}`,
);
config.app.security.csp = csp;

if (JSON.stringify(config) !== before) {
  writeFileSync(CONFIG, JSON.stringify(config, null, 2) + "\n");
  console.log(
    `apply-env: tauri.conf.json updated (${name} ${version} build ${build},` +
      ` connect-src: ${allowed.join(" ") || "site only"})`,
  );
}

// a half-set update source would build an app that checks a site it can
// never believe, which is worth one line of warning rather than a failure
if (origin(settings.UPDATE_URL) && !settings.UPDATE_PUBLIC_KEY) {
  console.warn(
    "apply-env: UPDATE_URL is set but UPDATE_PUBLIC_KEY is empty - the app\n" +
      "           will refuse every manifest. Run: npm run sign:update -- keygen",
  );
}
