# tauri-plugin-qshare-nfc

The phone pretends to be an NFC tag holding the share link, so the other
person only has to hold their phone against it — they need no app, no
camera and no pairing. Android only; everywhere else every command quietly
answers "not supported".

`tauri-plugin-nfc`, the official one, only *reads and writes* real tags,
which is the opposite of what is needed here. Hence this plugin.

## How it works

Android's host card emulation (HCE) lets an app answer a reader as if it
were a smartcard. `NdefHostService` is such a service: it serves an NFC
Forum **Type 4 tag** holding one NDEF URI record — the QShare link. Any
phone that can read a tag reads it, and opens the link.

| File | What |
|---|---|
| `android/src/main/java/NdefHostService.kt` | The APDU conversation: SELECT application, SELECT capability container, SELECT NDEF file, READ BINARY |
| `android/src/main/java/NdefPayload.kt` | The link packed into an NDEF message, with the length prefix a Type 4 tag wants |
| `android/src/main/java/QshareNfcPlugin.kt` | The commands below |
| `android/src/main/res/xml/qshare_nfc_apdu.xml` | The AID the service answers to |

The service is registered in the plugin's own `AndroidManifest.xml` with
`BIND_NFC_SERVICE`, and the NFC hardware is declared `required="false"`, so
the app still installs on phones without NFC.

## Commands

| Command | Does |
|---|---|
| `status` | `{ supported, enabled }` — has NFC with HCE, and whether it is switched on |
| `share` | `{ url }` — start handing this link to whoever taps the phone |
| `stop` | Stop |

From JavaScript, go through [`src/platform/nfc.ts`](../../../src/platform/nfc.ts)
rather than `invoke` directly: it is quiet about failure and is a no-op off
Android.

```ts
import { nfcStatus, nfcShare, nfcStop, onNfcHandedOver } from "@/platform/nfc";

const { supported, enabled } = await nfcStatus();
if (supported && enabled) await nfcShare(link);
const off = await onNfcHandedOver(() => toast("card taken"));
```

`onNfcHandedOver` fires when a reader has actually taken the card, which is
what the NFC side of the share card animates on.

## Limits

- **Android only.** iOS cannot emulate an NDEF tag from an app.
- The screen has to be on and the phone unlocked — Android's rule, not ours.
- Reading by an iPhone is the usual case for background tag reading, but it
  is not promised by Apple's documentation; test it on real phones.
