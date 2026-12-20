/**
 * Handing data to other apps. On Android MainActivity's bridge does it, a
 * website uses what the browser has
 */
interface ShareBridge {
  shareText(text: string): void;
  openFile(name: string, mime: string, content: string, share: boolean): void;
  openBinaryFile?(
    name: string,
    mime: string,
    base64: string,
    share: boolean,
  ): void;
}

const bridge = (): ShareBridge | undefined => {
  const found = (window as unknown as { QShareWidget?: Partial<ShareBridge> })
    .QShareWidget;
  return found?.openFile ? (found as ShareBridge) : undefined;
};

/** False when there is nothing to share with: the text is then copied */
export async function shareText(text: string): Promise<boolean> {
  const android = bridge();
  if (android) {
    android.shareText(text);
    return true;
  }
  if (navigator.share) {
    // closing the system dialog is not an error
    await navigator.share({ text }).catch(() => {});
    return true;
  }
  await navigator.clipboard.writeText(text);
  return false;
}

/** `share`: send it somewhere; otherwise open it in the app for that type */
export function giveFile(
  name: string,
  mime: string,
  content: string,
  share = false,
) {
  const android = bridge();
  if (android) return android.openFile(name, mime, content, share);
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** The same, for a picture or anything else that is not text */
export function giveBinaryFile(
  name: string,
  mime: string,
  base64: string,
  share = false,
) {
  const android = bridge();
  if (android?.openBinaryFile) {
    return android.openBinaryFile(name, mime, base64, share);
  }
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
