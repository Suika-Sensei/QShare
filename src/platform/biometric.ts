/**
 * Fingerprint/face unlock - Android only (the plugin also lists iOS/macOS,
 * but this project ships no iOS build, and the desktop target doesn't
 * register the plugin at all, see `src-tauri/src/lib.rs`). Every function
 * here fails soft to "not available" instead of throwing, since most of the
 * app runs where there is no such plugin at all (web, desktop)
 */
import { isTauri } from "./index";

export async function biometricAvailable(): Promise<boolean> {
  if (!isTauri) return false;
  try {
    const { checkStatus } = await import("@tauri-apps/plugin-biometric");
    return (await checkStatus()).isAvailable;
  } catch {
    return false;
  }
}

/**
 * Encrypts `dataB64` behind a fingerprint/face prompt; the OS keystore holds
 * the actual key, tied to that one authentication. `null` on cancel/failure
 */
export async function biometricEncrypt(
  reason: string,
  dataB64: string,
): Promise<string | null> {
  try {
    const { biometricCipher } = await import("@tauri-apps/plugin-biometric");
    return (await biometricCipher(reason, { dataToEncrypt: dataB64 })).data;
  } catch {
    return null;
  }
}

export async function biometricDecrypt(
  reason: string,
  wrappedB64: string,
): Promise<string | null> {
  try {
    const { biometricCipher } = await import("@tauri-apps/plugin-biometric");
    return (await biometricCipher(reason, { dataToDecrypt: wrappedB64 })).data;
  } catch {
    return null;
  }
}
