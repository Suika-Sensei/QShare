# TODO

## NFC: share a link without the app on the other side

- [x] Own Android plugin (Kotlin, `HostApduService`): emulate an NFC Forum
      Type 4 tag with one URI record —
      `src-tauri/plugins/tauri-plugin-qshare-nfc`. `tauri-plugin-nfc` only
      reads and writes tags, so it was removed.
- [x] Wire it to the flipped NFC side of the QR card
      (`src/components/NfcCard`).
- [ ] Still to check on real phones: hold the phone against an iPhone and
      against another Android. Reading by an iPhone is not promised by
      Apple's docs.
- [x] Web page that shows all contacts: `src/web/Receiver.tsx`, opened by a
      link like `HTTPS://<site>/<data>` or `https://<site>/#<data>`. Still to do:
      host the built site (`npm run build`, `dist/`) with a fallback to
      `index.html` for any path (`public/_redirects` covers Netlify and
      Cloudflare Pages), then set `VITE_SHARE_URL` (see `.env.example`) so QR
      codes become links.

## BLE: exchange contacts when two phones are close

- [x] Own Android plugin rather than `tauri-plugin-blew` (AGPL-3.0, which
      the app would have had to take on) —
      `src-tauri/plugins/tauri-plugin-qshare-ble`.
- [x] Ask for confirmation before anything is sent.
- [ ] Try it between two real phones: advertising support differs by model.

## Security (the plan, what is left of it)

- [x] CRC-32 integrity extension in the protocol, `tel:` hardening.
- [x] Encryption at rest for contacts / profiles / networks, behind the app
      lock.
- [ ] Encrypted backup export: `hooks/backup.ts` still writes
      `qshare-backup.json` in plain text, so a leaked file is readable even
      when the app lock is on.
- [x] App lock: PIN and biometrics.
- [ ] Build hardening: R8/ProGuard for the app module, a release-only
      devtools blocker, optional JS obfuscation.

## Before publishing

- [ ] Credit Arcticons (CC BY-SA 4.0) for the monobank icon.
- [x] Licence: MIT (`LICENSE`), set in `package.json` and every `Cargo.toml`.
- [ ] Host the update manifest: `npm run sign:update -- keygen`, put the
      public key into `.env`, the APK and `android.json` under `UPDATE_URL`.
