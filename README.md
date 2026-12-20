# QShare

> Share your contacts, profiles and loyalty cards with a QR code — on Android and on the web.

[![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20Web%20%7C%20Desktop-green.svg)](https://tauri.app/)
[![Tauri](https://img.shields.io/badge/Tauri-2-blue.svg)](https://tauri.app/)
[![React](https://img.shields.io/badge/React-19.1-61dafb.svg)](https://react.dev/)
![Status](https://img.shields.io/badge/Status-Early%20Development-yellow.svg)

QShare packs everything you want to hand over — your networks, your name and
photo, your store cards — into a single code. The other person scans it with
any camera: with the app they get a contact card, without it they get a web
page. Nothing is uploaded anywhere; the code *is* the data.

## 📸 Screenshots

### Phone

| Share | Expanded card | Pinned cards |
|---|---|---|
| ![Share](./assets/screenshots/phone-share.png) | ![Card](./assets/screenshots/phone-card.png) | ![Pinned](./assets/screenshots/phone-pinned.png) |

| My networks | Account | Settings |
|---|---|---|
| ![Networks](./assets/screenshots/phone-networks.png) | ![Account](./assets/screenshots/phone-account.png) | ![Settings](./assets/screenshots/phone-settings.png) |

| Contacts | Welcome tour | Light theme |
|---|---|---|
| ![Contacts](./assets/screenshots/phone-contacts.png) | ![Welcome](./assets/screenshots/phone-welcome.png) | ![Light](./assets/screenshots/phone-share-light.png) |

### Website / desktop

The same code runs as a site. From 1024px wide it lays itself out for a big
screen: navigation on top, the card and the code side by side.

| Share | Light theme |
|---|---|
| ![Web](./assets/screenshots/web-share.png) | ![Web light](./assets/screenshots/web-share-light.png) |

| Account | Settings |
|---|---|
| ![Web account](./assets/screenshots/web-account.png) | ![Web settings](./assets/screenshots/web-settings.png) |

## ✨ What it does

- **One code for everything you share** — networks, a profile (name, role,
  city, photo, banner), packed by our own binary protocol so the code stays
  sparse enough for a camera to read.
- **236 networks and shops**, from Telegram to Kaufland, as *data*: new ones
  appear without a rebuild (see [`src/data/README.md`](./src/data/README.md)).
- **Loyalty cards and barcodes** — EAN-13, EAN-8 and Code 128 as well as QR.
  A shop card is pinned, never folded into the shared code.
- **Profiles** — "Personal", "Work", "Payment": each one shares its own set.
- **Scan and keep** — a scanned card lands in Contacts, with history.
- **Works without the app on the other side** — a code can carry a link to
  your own site, which shows the same card in a browser.
- **NFC and Bluetooth LE** (Android) — hand the card over by a tap or to a
  phone nearby, no camera involved.
- **App lock** — PIN and biometrics; while it is on, contacts, profiles and
  the network list are encrypted at rest.
- **Home-screen widget, Quick Settings tile, launcher shortcuts** (Android).
- **Updates from our own site** (Android), signed with our key — see
  [the plugin's README](./src-tauri/plugins/tauri-plugin-qshare-update/README.md).
- Light and dark, six accent colours, two styles (Material and Liquid Glass),
  Ukrainian / English / German.

## 🛠️ Tech stack

| Part | What |
|---|---|
| Frontend | React 19.1, Vite 7, TailwindCSS 4.1, TypeScript |
| UI | Material Design 3 via the local `material-react` wrapper |
| Shell | Tauri 2 (Android, and the same code as a plain website) |
| Protocol | Rust (`crates/qshare-core`) compiled to WASM for the browser |
| Native | Kotlin — four Tauri plugins of our own |

## ⚙️ Configuration: one `.env`

Everything about *this copy* of QShare that is not code lives in one file.
Copy [`.env.example`](./.env.example) to `.env` and edit it: app name, app id,
version and build number, Android SDK levels, the site that opens shared
contacts, and the update source.

```bash
cp .env.example .env
npm run env      # spreads it over the project; runs by itself before dev/build
```

`scripts/apply-env.mjs` writes the values into `package.json`,
`src-tauri/Cargo.toml`, `tauri.conf.json`, the Android Gradle files and the
Kotlin package name, and keeps the content security policy in step. It
refuses nonsense (a bad app id, `minSdk` above `targetSdk`) before Gradle
gets a chance to fail confusingly.

## 🚀 Getting started

### Prerequisites

1. **Node.js** 18 or later
2. **Rust** via [rustup](https://rustup.rs/)
3. For Android: **Android Studio**, the SDK, the NDK, and a JDK 21
4. Rust Android targets:

   ```bash
   rustup target add aarch64-linux-android armv7-linux-androideabi i686-linux-android x86_64-linux-android
   ```

5. `ANDROID_HOME`, `NDK_HOME` and `JAVA_HOME` pointing at them

### Install

```bash
npm install
cp .env.example .env
```

### Run

```bash
npm run dev            # the website, on http://localhost:1420
npm run tauri dev      # the desktop shell
npm run tauri android dev
```

### Build

```bash
npm run build                      # the website -> dist/
npm run tauri android build        # release APK/AAB
npm run tauri android build -- --debug
```

Output: `src-tauri/gen/android/app/build/outputs/`.

### ⚠️ After Tauri regenerates the Android project

`src-tauri/gen/` is generated. Two things have to be put back by hand:

```bash
./scripts/patch-mainactivity.sh    # back button, camera, edge-to-edge
npm run env                        # package name and SDK levels
```

The plugin entries in `tauri.settings.gradle` and `app/tauri.build.gradle.kts`
are regenerated identically, so they need no patch.

## 📁 Project structure

```text
QShare.js/
├── src/                      Frontend (React)
│   ├── components/           AppLock, Barcode, ContactList, Navigation,
│   │                         NetworkTile, NfcCard, Onboarding, QRCode,
│   │                         ProfileSwitcher, SharedProfile, SocialNetwork*,
│   │                         ui/ (Button, SearchField, Chip, Notice…)
│   ├── pages/                Home (share/scan/pinned/networks), Contacts,
│   │                         Account, Settings
│   ├── platform/             Everything that needs Tauri, with a web
│   │                         fallback: storage, crypto, secureKey, biometric,
│   │                         nfc, ble, update, widget, files, routes
│   ├── protocol/             Browser side of the QR format + the built WASM
│   ├── data/                 socialNetworks.json — the catalogue (see README)
│   ├── hooks/                Profiles, contacts, app lock, scan history…
│   ├── i18n/                 uk / en / de
│   └── web/Receiver.tsx      The page a shared link opens
│
├── crates/
│   ├── qshare-core/          The QR protocol in Rust (see its README)
│   └── qshare-wasm/          Its wrapper for the browser
│
├── src-tauri/
│   ├── src/lib.rs            Tauri commands and plugin registration
│   ├── plugins/              Our own plugins (below)
│   ├── capabilities/         Permissions
│   ├── gen/android/          ⚠️ generated — see the patch note above
│   └── tauri.conf.json       Written by scripts/apply-env.mjs
│
├── material-react/           Local MD3 wrapper library (its own repository);
│                             `npm run demo` there shows every component
├── scripts/                  env, android-package, sign-update, build-wasm,
│                             test-protocol, patch-mainactivity, gen-accents
├── assets/screenshots/       The pictures above
└── .env.example              Every setting, documented
```

## 🔌 Plugins

Ours, in `src-tauri/plugins/`:

| Plugin | What it does |
|---|---|
| [`tauri-plugin-qshare-update`](./src-tauri/plugins/tauri-plugin-qshare-update/README.md) | Signed updates from our own site, with a background subscription |
| [`tauri-plugin-qshare-nfc`](./src-tauri/plugins/tauri-plugin-qshare-nfc/README.md) | The phone pretends to be an NFC tag holding the share link |
| [`tauri-plugin-qshare-ble`](./src-tauri/plugins/tauri-plugin-qshare-ble/README.md) | Hands the card to a phone nearby over Bluetooth LE |
| `tauri-plugin-barcode-scanner` | Vendored copy of the official scanner |

Third party: `tauri-plugin-store`, `tauri-plugin-opener`,
`tauri-plugin-biometric`.

## 🧪 Development

```bash
npx tsc --noEmit        # types
npm run test:protocol   # the QR format, round trip + fuzz
(cd material-react && npm run demo)   # every UI component on one page
npm run build:wasm      # after changing crates/qshare-core
cd crates && cargo test
```

### Releasing an Android update

```bash
npm run sign:update -- keygen                       # once, keeps update-key.pem
npm run sign:update -- sign path/to/app.apk         # writes android.json + .sig
```

Put the APK, `android.json` and `android.json.sig` under `UPDATE_URL`. The
private key never leaves your machine and is gitignored. Note the `--`: npm
eats the flags without it.

## 📄 License

[MIT](./LICENSE) — © 2025-2026 Suika-Sensei. The bundled `material-react`
is MIT as well; third-party assets keep their own licences, listed below.

## 👏 Acknowledgments

- [Tauri](https://tauri.app/), [Material Web](https://github.com/material-components/material-web),
  [Material Symbols](https://fonts.google.com/icons)
- Network logos from [simple-icons](https://simpleicons.org) (CC0)
- The monobank icon from [Arcticons](https://arcticons.onnno.nl/) (CC BY-SA 4.0)
