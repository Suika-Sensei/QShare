# tauri-plugin-qshare-update

Updates the Android app from our own website, without a store.

## How a build reaches a phone

1. Raise `APP_VERSION` (and `APP_BUILD`, if it is set) in `.env`, build the
   APK, then `npm run sign:update -- sign qshare.apk` - it takes the version
   and the build number from the same `.env` and writes `android.json` and
   `android.json.sig`.
2. All three files go to `https://qshare.app/update/`.
3. The phone reads the manifest and its detached signature over https (no
   redirects, size-capped), checks the signature against the Ed25519 key
   compiled into the app, downloads the APK and refuses it unless the
   SHA-256 matches the signed manifest.
4. `PackageInstaller` hands the file to Android, which installs it only if
   it carries the same signing key as the app already on the phone.

So a broken-into website, or a man in the middle holding a valid
certificate for the site, still cannot get a build installed: they would
need the private signing key *and* the app's release keystore.

## Set-up, once

```bash
npm run sign:update -- keygen            # writes update-key.pem (gitignored)
```

Put the printed public key into `UPDATE_PUBLIC_KEY` in `.env`, next to
`UPDATE_URL` (where the manifest and the APKs live) and
`UPDATE_EVERY_HOURS`. Gradle reads that one file and compiles the three
values in, so the running app still cannot be pointed somewhere else by a
page — see `UpdateSource.kt`. An empty `UPDATE_URL` or key builds an app
without updating from a site at all, and the Settings rows disappear. Losing
`update-key.pem` means every installed phone stops seeing updates, so keep
a copy somewhere safe and off the server.

## Manifest format

```json
{
  "version": "1.4.0",
  "versionCode": 14,
  "url": "https://qshare.app/update/qshare-1.4.0.apk",
  "sha256": "441a54…",
  "size": 18234112,
  "minSdk": 24,
  "notes": { "uk": "…", "en": "…", "de": "…" }
}
```

`versionCode` is what decides whether anything is on offer: it is compared
against the installed one, which is why `APP_BUILD` has to grow with every
build that goes out. `version` is only shown. `notes` is picked by the app's language and
falls back to `en`. The signature covers the file byte for byte, so the
manifest must be uploaded exactly as the script wrote it.

## The subscription

`subscribe(hours, title, text)` starts a WorkManager periodic check
(`qshare-update-check`, only on a connection). When it finds a
`versionCode` it has not announced yet, it posts one notification on the
`qshare-updates` channel; `{version}` in the words is replaced. It never
downloads or installs on its own — the person opens the app and decides.

## Commands

`current`, `check`, `download`, `install`, `cancel`, `subscribe`,
`unsubscribe`, `subscription`; events `download` (`progress` 0..1) and
`install` (`state`: installed | cancelled | failed | pending). The
JavaScript side is `src/platform/update.ts`, the UI
`src/pages/Settings/UpdateTiles.tsx`.
