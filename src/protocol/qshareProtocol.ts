/**
 * Протокол QShare для QR-кодів. Саме пакування - у Rust (crates/qshare-core,
 * там і опис формату), тут лише те, що пов'язано з браузером: адреси сайтів,
 * data URL картинок і вибір картинок за довжиною коду.
 *
 * ПЕРЕД першим викликом треба дочекатися loadProtocol()
 */
import init, { decode, encode } from "./wasm/qshare_wasm";

/** Завантажує WebAssembly. Викликається один раз перед показом сторінки */
export const loadProtocol = () => init();

/** [network id, value, custom title] */
export type ShareEntry = [id: string, value: string, title?: string];

/** Те, що людина розповіла про себе. Усе - звичайний текст */
export interface ShareProfile {
  name?: string;
  age?: string;
  role?: string;
  company?: string;
  city?: string;
  about?: string;
  /** Крихітні картинки як data URL. Кодуються тільки через SharePictures */
  photo?: string;
  banner?: string;
}

/** Уже стиснені картинки (data URL), які треба вкласти в код */
export interface SharePictures {
  photo?: string;
  banner?: string;
}

const PROFILE_FIELDS = [
  "name",
  "age",
  "role",
  "company",
  "city",
  "about",
] as const;

const PICTURES_MAX_TEXT = 2600;
// Коли контактів багато, малі картинки все одно їдуть: код щільніший, зате
// людину видно. Далі вже камера не впорається. Межа рахується від 4296
// символів, які вміщає буквено-цифровий QR рівня L (див. QRCode/mode.ts)
const PICTURES_HARD_LIMIT = 3900;

export type ShareResult =
  /** partial: частину даних зрозуміє тільки новіша версія застосунку */
  | {
      kind: "ok";
      entries: ShareEntry[];
      partial: boolean;
      profile?: ShareProfile;
    }
  /** код зроблений новішою головною версією, прочитати його неможливо */
  | { kind: "newer" };

const MAGIC = "QS:";
// Значення, яке замінює невідомий префікс чи суфікс
export const MISSING_PART = "\u2026";
// Найбільший QR вміщає близько 4300 символів, довше - точно не наш код
const MAX_TEXT = 5000;

/** Байти картинки з data URL */
function pictureBytes(url?: string): number[] | undefined {
  if (!url) return undefined;
  const data = atob(url.slice(url.indexOf(",") + 1));
  return Array.from(data, (c) => c.charCodeAt(0));
}

// чужі байти вже перевірені в Rust: це невелика WebP або JPEG
function pictureUrl(bytes?: number[]): string | undefined {
  if (!bytes) return undefined;
  const type = bytes[0] === 0xff ? "jpeg" : "webp";
  return `data:image/${type};base64,${btoa(String.fromCharCode(...bytes))}`;
}

/**
 * Головна функція кодування: список мереж -> текст для QR-коду.
 * З `origin` ("https://сайт") це посилання на сторінку одержувача
 */
export function encodeShare(
  entries: ShareEntry[],
  origin?: string,
  profile?: ShareProfile,
  pictures?: SharePictures,
): string {
  const input = {
    entries,
    // лише текстові поля: фото з акаунта не повинно потрапити сюди
    profile:
      profile &&
      Object.fromEntries(PROFILE_FIELDS.map((key) => [key, profile[key]])),
    photo: pictureBytes(pictures?.photo),
    banner: pictureBytes(pictures?.banner),
  };
  const data = encode(
    JSON.stringify(input, (_, value) =>
      // половинки емодзі Rust не приймає
      typeof value === "string"
        ? value.replace(/\p{Surrogate}/gu, "\uFFFD")
        : value,
    ),
  );
  // Велика літера: тільки так QR лишається в буквено-цифровому режимі
  return origin
    ? `HTTPS://${new URL(origin).host.toUpperCase()}/${data}`
    : MAGIC + data;
}

/**
 * Код із найкращими картинками, які ще влазять: `tiers` ідуть від кращих до
 * гірших. Найкращі - лише поки код рідкий, решта - аж до межі читабельності
 */
export function encodeShareWithPictures(
  entries: ShareEntry[],
  origin: string | undefined,
  profile: ShareProfile | undefined,
  tiers: SharePictures[],
  [best, hard]: [number, number] = [PICTURES_MAX_TEXT, PICTURES_HARD_LIMIT],
): string {
  const attempts = [
    ...tiers.map((pictures) => [pictures, best] as const),
    ...tiers
      .slice(1)
      .map((pictures) => [pictures, hard] as const),
  ];
  for (const [pictures, limit] of attempts) {
    if (!pictures.photo && !pictures.banner) continue;
    const text = encodeShare(entries, origin, profile, pictures);
    if (text.length <= limit) return text;
  }
  return encodeShare(entries, origin, profile);
}

/**
 * Дані зі скануваного тексту: "QS:...", або посилання на НАШ сайт (шлях чи "#").
 * Чужа адреса, навіть схожа на наші дані, лишається звичайним посиланням
 */
function extractData(text: string, sites: string[]): string | null {
  if (text.startsWith(MAGIC)) return text.slice(MAGIC.length);

  try {
    const url = new URL(text);
    if (!/^https?:$/.test(url.protocol)) return null;
    if (!sites.some((site) => new URL(site).host === url.host)) return null;
    const data = decodeURIComponent(url.hash.slice(1) || url.pathname.slice(1))
      .replace(/\/$/, "")
      .toUpperCase();
    if (!data) return null;
    return data.startsWith(MAGIC) ? data.slice(MAGIC.length) : data;
  } catch {
    return null;
  }
}

/**
 * Головна функція декодування. Повертає null, якщо це не наш код або він
 * пошкоджений. Відсканованим даним не можна довіряти: QR міг зробити хто
 * завгодно.
 */
export function decodeShare(
  text: string,
  /** Адреси сайтів, чиї посилання вважаються кодами QShare */
  sites: string[] = [],
): ShareResult | null {
  if (text.length > MAX_TEXT) return null;
  const data = extractData(text, sites);
  if (data === null) return null;
  const json = decode(data);
  if (!json) return null;

  const read = JSON.parse(json);
  if (read.kind === "newer") return { kind: "newer" };
  const { entries, partial, photo, banner } = read;
  let profile: ShareProfile | undefined = read.profile;
  if (photo || banner) {
    profile = { ...profile };
    if (photo) profile.photo = pictureUrl(photo);
    if (banner) profile.banner = pictureUrl(banner);
  }
  return profile
    ? { kind: "ok", entries, partial, profile }
    : { kind: "ok", entries, partial };
}
