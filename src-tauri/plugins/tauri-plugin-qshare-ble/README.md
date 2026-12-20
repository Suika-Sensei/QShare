# tauri-plugin-qshare-ble

Hands the card to a phone nearby over Bluetooth LE, and picks one up from
another phone. No pairing, no internet, nothing leaves the room: the phone
showing a card serves it over GATT, the phone looking for one reads it.
Android only; everywhere else the commands answer "not supported" and the
app simply does not offer the feature.

`tauri-plugin-blew` was the alternative. It is AGPL-3.0, which the whole app
would have had to take on, so this plugin was written instead.

## How it works

| File | What |
|---|---|
| `android/src/main/java/CardServer.kt` | Advertises, and serves the card from a GATT characteristic |
| `android/src/main/java/CardClient.kt` | Finds phones that advertise the service and reads the card |
| `android/src/main/java/QshareBlePlugin.kt` | The commands below, plus the events |

Two fixed UUIDs:

```text
service         00007148-0000-1000-8000-00805f9b34fb
card (read)     00007149-0000-1000-8000-00805f9b34fb
```

The advertisement also carries the name the sharer gave themselves (service
data, 20 bytes at most), so the other side can show who is offering a card
before connecting. The card itself is the same text a QR code would hold,
read over GATT and, when it is bigger than one MTU, in pieces.

## Commands

| Command | Does |
|---|---|
| `status` | `{ supported, enabled, canAdvertise, granted, advertising, scanning }` |
| `request_permissions` | Asks for "nearby devices" (and, below Android 12, location) |
| `advertise` | `{ payload, name }` — start offering the card |
| `stop_advertising` | Stop offering |
| `scan` | Start looking for phones nearby |
| `stop_scan` | Stop looking |
| `fetch` | `{ address }` — connect to one and read its card |

Events: a phone found (`{ address, name, rssi }`), and the card having been
taken by somebody.

## From JavaScript

Go through [`src/platform/ble.ts`](../../../src/platform/ble.ts):

```ts
import {
  bleStatus, bleAsk, bleAdvertise, bleStopAdvertising,
  bleScan, bleStopScan, bleFetch, onBlePhone, onBleTaken,
} from "@/platform/ble";

const status = await bleStatus();
if (!status.granted) await bleAsk();
await bleAdvertise(code, "Alex");          // show the card
const off = onBlePhone((phone) => list.push(phone));  // or look for one
const card = await bleFetch(phone.address);
```

## Limits

- **Android only**, and advertising needs hardware support: some older
  phones can scan but not advertise, which is what `canAdvertise` reports.
- Android 12 and later need the "nearby devices" permission; before that,
  Bluetooth scanning needed the location permission, which is why both are
  in the manifest with an `android:maxSdkVersion`.
- Nothing is sent before the person confirms — that gate belongs to the UI,
  not to this plugin, and it has to stay there.
