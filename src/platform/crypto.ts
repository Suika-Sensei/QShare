/**
 * At-rest encryption for the app lock (`useAppLock`). Plain Web Crypto
 * (`SubtleCrypto`) - it is in every browser and in Tauri's webview too, so
 * there is nothing extra to install, and it is the audited implementation,
 * not a hand-rolled one.
 */

const AES = "AES-GCM";
const IV_BYTES = 12;

function toB64(bytes: Uint8Array): string {
  let text = "";
  for (const byte of bytes) text += String.fromCharCode(byte);
  return btoa(text);
}

function fromB64(text: string): Uint8Array {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0));
}

export const randomSaltB64 = () => toB64(crypto.getRandomValues(new Uint8Array(16)));

/** A fresh key to actually encrypt the stores with */
export function randomKey(): Promise<CryptoKey> {
  return crypto.subtle.generateKey({ name: AES, length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);
}

/** Same PIN + same salt -> same key, always. Never exported/stored itself */
export async function deriveKey(pin: string, saltB64: string): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(pin),
    "PBKDF2",
    false,
    ["deriveKey"],
  );
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: fromB64(saltB64) as BufferSource, iterations: 210_000, hash: "SHA-256" },
    material,
    { name: AES, length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

async function encryptBytes(key: CryptoKey, data: Uint8Array): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const cipher = new Uint8Array(
    await crypto.subtle.encrypt({ name: AES, iv: iv as BufferSource }, key, data as BufferSource),
  );
  const out = new Uint8Array(iv.length + cipher.length);
  out.set(iv);
  out.set(cipher, iv.length);
  return toB64(out);
}

async function decryptBytes(key: CryptoKey, text: string): Promise<Uint8Array> {
  const bytes = fromB64(text);
  const iv = bytes.slice(0, IV_BYTES);
  const cipher = bytes.slice(IV_BYTES);
  return new Uint8Array(
    await crypto.subtle.decrypt({ name: AES, iv: iv as BufferSource }, key, cipher as BufferSource),
  );
}

/** Wraps the master key with a PIN-derived key, so only the PIN unlocks it */
export const wrapKey = async (kek: CryptoKey, key: CryptoKey): Promise<string> =>
  encryptBytes(kek, new Uint8Array(await crypto.subtle.exportKey("raw", key)));

/** Throws on a wrong PIN (the GCM tag fails to verify) - that IS the check */
export async function unwrapKey(kek: CryptoKey, wrapped: string): Promise<CryptoKey> {
  const raw = await decryptBytes(kek, wrapped);
  return crypto.subtle.importKey("raw", raw as BufferSource, { name: AES, length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);
}

/** The master key as plain base64 - only to hand to the OS biometric vault,
 * never saved on its own */
export const exportKeyB64 = async (key: CryptoKey): Promise<string> =>
  toB64(new Uint8Array(await crypto.subtle.exportKey("raw", key)));

export const importKeyB64 = (b64: string): Promise<CryptoKey> =>
  crypto.subtle.importKey("raw", fromB64(b64) as BufferSource, { name: AES, length: 256 }, true, [
    "encrypt",
    "decrypt",
  ]);

export const encryptValue = (key: CryptoKey, value: unknown): Promise<string> =>
  encryptBytes(key, new TextEncoder().encode(JSON.stringify(value)));

export async function decryptValue<T>(key: CryptoKey, text: string): Promise<T> {
  const bytes = await decryptBytes(key, text);
  return JSON.parse(new TextDecoder().decode(bytes)) as T;
}
