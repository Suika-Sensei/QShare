const COVER_SIZE = 320;

/**
 * Center-crops a picked image to a small square JPEG data URL, so it can be
 * saved in the settings store without bloating it
 */
export async function readCover(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);

  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = COVER_SIZE;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is not available");

  context.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    COVER_SIZE,
    COVER_SIZE,
  );
  bitmap.close();

  return canvas.toDataURL("image/jpeg", 0.85);
}
