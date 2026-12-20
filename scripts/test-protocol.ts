/**
 * npm run test:protocol
 *
 * Головне тут - "золотий" код нижче. Якщо хтось переставить або видалить
 * елемент таблиці протоколу, уже роздані QR-коди почнуть читатися неправильно,
 * і ця перевірка впаде.
 */
import {
  encodeShare,
  encodeShareWithPictures,
  decodeShare,
  type ShareEntry,
} from "@/protocol/qshareProtocol";
import { readFileSync } from "node:fs";
import { initSync } from "@/protocol/wasm/qshare_wasm";
import { normalizeValue } from "@/protocol/normalize";
import { bare } from "@/protocol/pictureData";
import { vcard } from "@/protocol/vcard";
import { readContacts } from "@/protocol/readContacts";
import { contactFromLink } from "@/protocol/contactFromLink";

initSync({ module: readFileSync("src/protocol/wasm/qshare_wasm_bg.wasm") });

let failed = 0;
function equal(name: string, actual: unknown, expected: unknown) {
  if (JSON.stringify(actual) === JSON.stringify(expected)) return;
  failed++;
  console.error(`FAIL ${name}\n  got      ${JSON.stringify(actual)}\n  expected ${JSON.stringify(expected)}`);
}
const ok = (entries: ShareEntry[], partial = false) => ({
  kind: "ok",
  entries,
  partial,
});

// По одному запису на кожен префікс, суфікс, набір символів і кілька мереж
const GOLDEN_ENTRIES: ShareEntry[] = [
  ...[
    "+380", "+", "open.spotify.com/playlist/", "open.spotify.com/user/",
    "youtube.com/playlist?list=", "www.youtube.com/playlist?list=",
    "music.youtube.com/playlist?list=", "music.apple.com/", "soundcloud.com/",
    "www.deezer.com/", "tidal.com/", "send.monobank.ua/jar/",
    "maps.app.goo.gl/", "drive.google.com/", "www.notion.so/", "zoom.us/j/",
    "stackoverflow.com/users/", "www.", "bc1q", "0x",
  ].map((prefix): ShareEntry => ["website", `${prefix}1`]),
  ...[
    "@gmail.com", "@ukr.net", "@icloud.com", "@outlook.com", "@proton.me",
    "@example.com", ".com.ua", ".com", ".ua", ".bsky.social",
  ].map((suffix): ShareEntry => ["email", `a${suffix}`]),
  ["number", "0501234567"],
  ["telegram", "some_user.1"],
  ["dogecoin", "Ab C?=1"],
  ["spotify", "😀", "Мій плейлист, ранок!"],
  ["litecoin", "x", "Road Trip"],
  ["viber", "", "ключ"],
];
const GOLDEN = "QS:615HKJDYJNQ0E75E-4ZQJX4B2UKSGOUW2L753M8$S05C14KC$*9BD0KVMUJ2D30+T51FAJ5Y5I1AO21AT4ZJNQ0AP7M-4ZQJ8K5900I33BE0*H2LHM*006O2AH1RU94NDS30OEASW5900RNMA00XK21QJPB4NKG:FDXC+-KB4F+I09XC5E55NSN8DID4VUS35SFG2TNRZ*JIBVYG7F684ZTNNSOD0W2*6HL394H:M2H607RSL3";

equal("golden decode", decodeShare(GOLDEN), ok(GOLDEN_ENTRIES));
equal("round trip", decodeShare(encodeShare(GOLDEN_ENTRIES)), ok(GOLDEN_ENTRIES));
equal("empty", decodeShare(encodeShare([])), ok([]));
equal("own network id", decodeShare(encodeShare([["brandnew", "v"]])), ok([["brandnew", "v"]]));
// фото й банер: тільки байти з WebP/JPEG
const picture = (bytes: string) => `data:image/webp;base64,${btoa(bytes)}`;
const vp8l = (side: number, extra = "") => {
  const bits = (side - 1) | ((side - 1) << 14);
  const data = "\x2f" + String.fromCharCode(bits & 255, (bits >> 8) & 255, (bits >> 16) & 255, (bits >>> 24) & 255) + extra;
  return picture("RIFF\x04\x00\x00\x00WEBPVP8L\x05\x00\x00\x00" + data);
};
const face = vp8l(64);
const one: ShareEntry[] = [["number", "7"]];
equal("pictures round trip", decodeShare(encodeShare(one, undefined, { name: "Ann" }, { photo: face, banner: face })), { ...ok(one), profile: { name: "Ann", photo: face, banner: face } });
equal("not a picture is ignored", decodeShare(encodeShare(one, undefined, undefined, { photo: picture("<svg/>") })), ok(one));
equal("picture of the profile itself is not sent", encodeShare(one, undefined, { name: "Ann", photo: face }), encodeShare(one, undefined, { name: "Ann" }));
const huge = vp8l(64, "x".repeat(2000));
equal("too large is left out", encodeShareWithPictures(one, undefined, undefined, [{ photo: huge }]), encodeShare(one));
equal("next tier is taken", encodeShareWithPictures(one, undefined, undefined, [{ photo: huge }, { photo: face }]), encodeShare(one, undefined, undefined, { photo: face }));
const chunk = (name: string, data: string) => name + String.fromCharCode(data.length, 0, 0, 0) + data + (data.length % 2 ? "\0" : "");
const riff = (body: string) => picture("RIFF" + String.fromCharCode(body.length + 4, 0, 0, 0) + "WEBP" + body);
equal("colour profile is cut out", bare(riff(chunk("VP8X", "x".repeat(10)) + chunk("ICCP", "profile") + chunk("VP8 ", "pixels!"))), riff(chunk("VP8 ", "pixels!")));
const mid = vp8l(64, "x".repeat(400));
const many: ShareEntry[] = Array.from({ length: 120 }, (_, i) => ["telegram", "somebody_" + i]);
const full = encodeShareWithPictures(many, undefined, undefined, [{ photo: huge }, { photo: mid }]);
equal("a small photo goes with a long list too", [encodeShare(many).length > 1700, full], [true, encodeShare(many, undefined, undefined, { photo: mid })]);
equal("a huge picture is dropped", decodeShare(encodeShare(one, undefined, undefined, { photo: vp8l(16000) })), ok(one));
for (const other of ["https://youtube.com/shorts", "https://linktr.ee/selena", "https://example.com/SALE2026"]) {
  equal(`another site stays a link: ${other}`, decodeShare(other, ["https://qshare.example"]), null);
}
equal("our own front page is not a code", decodeShare("https://qshare.example/", ["https://qshare.example"]), null);
const card = vcard(readContacts(JSON.stringify([["number", "+380501112233"], ["telegram", "ann"]]))!, { name: "Ann;\nEND:VCARD" });
equal("vcard keeps foreign text inside one line", card.split("\r\n").filter((l) => l === "END:VCARD").length, 1);
equal("vcard has phone and link", [card.includes("TEL;TYPE=CELL:+380501112233"), card.includes("URL:https://t.me/ann")], [true, true]);
equal("not a contact list", readContacts("{}"), null);
equal("foreign text", decodeShare("https://example.com"), null);

// Версії: складаємо байти вручну
const BASE41 = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ$*+-:";
function pack(bits: string): string {
  const bytes = bits.padEnd(Math.ceil(bits.length / 8) * 8, "0").match(/.{8}/g)!.map((b) => parseInt(b, 2));
  let text = "QS:";
  for (let i = 0; i < bytes.length; i += 2) {
    const pair = i + 1 < bytes.length;
    let n = pair ? bytes[i] * 256 + bytes[i + 1] : bytes[i];
    for (let k = 0; k < (pair ? 3 : 2); k++) {
      text += BASE41[n % 41];
      n = Math.floor(n / 41);
    }
  }
  return text;
}
const bin = (n: number, size: number) => n.toString(2).padStart(size, "0");
const V20 = bin(2, 3) + bin(0, 5);
/** Код старої версії 1.0: новий застосунок має читати його повністю */
const V10 = bin(1, 3) + bin(0, 5);
// мережа, без назви/префікса/суфікса, набір цифр, довжина 1, значення "7"
const seven = (network: number) => bin(network, 7) + "000" + "00" + "0001" + "0111";

equal("newer major", decodeShare(pack(bin(3, 3) + bin(0, 5) + "11111111")), { kind: "newer" });
equal("newer minor", decodeShare(pack(bin(2, 3) + bin(31, 5) + seven(0))), ok([["number", "7"]], true));
// код версії 1 читається далі, і 125 там - звичайна мережа, не утеча
equal("old major", decodeShare(pack(V10 + seven(0))), ok([["number", "7"]], false));
equal("old major, its own 125", decodeShare(pack(V10 + seven(125))), ok([["orcid", "7"]], false));
// 125 у версії 2 - утеча: далі varint із рештою номера (0 -> мережа 125)
// varint 0 - це "продовження нема" (1 біт) + три біти значення
const varint0 = "0" + bin(0, 3);
equal("wide network", decodeShare(pack(V20 + bin(125, 7) + varint0 + "000" + "00" + "0001" + "0111")), ok([["orcid", "7"]], false));
// розширення типу 1 довжиною 2 байти перед звичайним записом
const extension = bin(126, 7) + "0111" + "0010" + "1010101011001100";
equal("skips extension", decodeShare(pack(V20 + extension + seven(0))), ok([["number", "7"]], true));
equal("unknown prefix", decodeShare(pack(V20 + bin(0, 7) + "01" + bin(30, 5) + "0" + "00" + "0001" + "0111")), ok([["number", "\u20267"]], true));

// Посилання для людей без застосунку
const ORIGIN = "https://qshare.example";
const url = encodeShare(GOLDEN_ENTRIES, ORIGIN);
equal("url starts", url.startsWith("HTTPS://QSHARE.EXAMPLE/"), true);
equal("url decodes", decodeShare(url, [ORIGIN]), ok(GOLDEN_ENTRIES));
// браузер розбирає шлях, і дані не мають зіпсуватися (крапки, "/", "%")
equal("url survives URL parser", decodeShare(new URL(url).href, [ORIGIN]), ok(GOLDEN_ENTRIES));
equal("url is alphanumeric only", /^[0-9A-Z $%*+\-./:]*$/.test(url), true);
equal("hash form", decodeShare(`https://qshare.example/#${url.split("/").pop()}`, [ORIGIN]), ok(GOLDEN_ENTRIES));
equal("lowercase url", decodeShare(url.toLowerCase(), [ORIGIN]), ok(GOLDEN_ENTRIES));
equal("foreign url", decodeShare("https://example.com/hello", [ORIGIN]), null);
equal("not http", decodeShare("ftp://qshare.example/ABC"), null);

// Чужий випадковий текст не повинен кидати помилок чи вішати декодер
for (let i = 0; i < 20000; i++) {
  let text = "QS:";
  const length = Math.floor(Math.random() * 60);
  for (let k = 0; k < length; k++) text += BASE41[Math.floor(Math.random() * 41)];
  decodeShare(text);
}

equal("phone", normalizeValue("number", " +38 (050) 123-45-67 "), "+380501234567");
equal("username stays", normalizeValue("username|number", "john.doe"), "john.doe");
equal("spotify tracking", normalizeValue("link", "open.spotify.com/playlist/37i9?si=abc123"), "open.spotify.com/playlist/37i9");
equal("youtube list stays", normalizeValue("link", "youtube.com/playlist?list=PL1&si=x"), "youtube.com/playlist?list=PL1");
equal("si elsewhere stays", normalizeValue("link", "shop.example/item?si=42&utm_source=a#top"), "shop.example/item?si=42#top");

// Про автора: розширення типу 1
const me = { name: "Олена Коваль", age: "28", role: "UX designer", city: "Київ", about: "Hello **world**\nдругий рядок 😀" };
const withMe = decodeShare(encodeShare(GOLDEN_ENTRIES, ORIGIN, me), [ORIGIN]);
equal("profile round trip", withMe, { ...ok(GOLDEN_ENTRIES), profile: me });
equal("empty profile adds nothing", encodeShare([["number", "7"]], undefined, { name: " " }), encodeShare([["number", "7"]]));
equal("profile qs form", decodeShare(encodeShare([["number", "7"]], undefined, { name: "Ann" })), { ...ok([["number", "7"]]), profile: { name: "Ann" } });

// one plain link (a pinned contact's code) is read back as that contact
for (const [link, id, value] of [
  ["tel:+380501112233", "number", "+380501112233"],
  ["mailto:a@example.com", "email", "a@example.com"],
  ["https://t.me/name", "telegram", "name"],
  ["https://send.monobank.ua/jar/x", "monobank", "send.monobank.ua/jar/x"],
  ["https://example.com/page", "website", "example.com/page"],
  ["https://open.spotify.com/playlist/37i9", "spotifyplaylist", "open.spotify.com/playlist/37i9"],
  ["https://open.spotify.com/user/name", "spotify", "name"],
  ["https://www.youtube.com/playlist?list=PL1", "youtubeplaylist", "www.youtube.com/playlist?list=PL1"],
  ["https://www.youtube.com/@name", "youtube", "@name"],
  ["https://music.youtube.com/playlist?list=PL1", "youtubemusic", "music.youtube.com/playlist?list=PL1"],
  ["https://soundcloud.com/name/sets/mix", "soundcloudplaylist", "soundcloud.com/name/sets/mix"],
  ["https://soundcloud.com/name", "soundcloud", "name"],
  ["https://music.apple.com/ua/playlist/x/pl.1", "applemusic", "music.apple.com/ua/playlist/x/pl.1"],
  ["https://www.google.com/search?q=x", "website", "www.google.com/search?q=x"],
]) {
  const contact = contactFromLink(link);
  equal(`link ${link}`, [contact?.id, contact?.value], [id, value]);
}
for (const text of ["hello", "javascript:alert(1)", "tel:", "two words"])
  equal(`not a link: ${text}`, contactFromLink(text), null);

console.log(failed ? `${failed} check(s) failed` : "protocol: all checks passed");
process.exit(failed ? 1 : 0);
