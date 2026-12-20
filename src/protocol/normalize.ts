/**
 * Прибирає з значення все, що не потрібне для зв'язку, а місце в QR займає.
 * Застосовується тільки під час створення коду: в налаштуваннях лишається те,
 * що ввела людина.
 */

// Мітки відстеження, які не впливають на те, яка сторінка відкриється
const TRACKING = /^(utm_\w+|fbclid|gclid|igsh|igshid)$/;
// Ці назви службові лише на музичних і відеосайтах
const MEDIA_HOSTS = /(^|\.)(spotify\.com|youtube\.com|youtu\.be|soundcloud\.com)$/;
const MEDIA_TRACKING = /^(si|feature|pp)$/;

function cleanLink(value: string): string {
  const query = value.indexOf("?");
  if (query === -1) return value;

  // Параметри ріжемо як текст, щоб URL не перекодував решту посилання
  const [params, ...hash] = value.slice(query + 1).split("#");
  const host = value.slice(0, query).split("/")[0].toLowerCase();
  const kept = params.split("&").filter((param) => {
    const name = param.split("=")[0];
    return !(
      TRACKING.test(name) ||
      (MEDIA_HOSTS.test(host) && MEDIA_TRACKING.test(name))
    );
  });

  return (
    value.slice(0, query) +
    (kept.length ? `?${kept.join("&")}` : "") +
    (hash.length ? `#${hash.join("#")}` : "")
  );
}

/**
 * "tel:" не повинен уміти набрати MMI/USSD-команду (`*21*...#`): на частині
 * телефонів такий номер набирається сам, без підтвердження. Застосовується
 * там, де значення справді стає клікабельним "tel:" посиланням
 */
export const stripMmi = (value: string) => value.replace(/[*#]/g, "");

export function normalizeValue(valueType: string | undefined, value: string) {
  // пароль переносимо байт у байт: пробіл з краю теж може бути символом
  if (valueType === "secret") return value;

  const trimmed = value.trim();
  if (valueType === "link") return cleanLink(trimmed);

  // "+38 (050) 123-45-67" -> "+380501234567". Імена користувачів не чіпаємо
  const isPhone =
    valueType === "number" ||
    (valueType === "username|number" && /^\+[\d\s().-]+$/.test(trimmed));
  return isPhone ? trimmed.replace(/[\s().-]/g, "") : trimmed;
}
