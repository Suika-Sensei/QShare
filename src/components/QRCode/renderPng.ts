import { qrMode } from "./mode";
import QRCodeStyling from "qr-code-styling";

/** Past this many characters a code is too dense for a picture in it */
export const LOGO_LIMIT = 900;

/**
 * The code as a PNG, drawn exactly like the one on screen. Used by the
 * home screen widgets and by "save as PNG"
 */
export async function renderQrPng({
  data,
  ink,
  size = 720,
  image,
}: {
  data: string;
  ink: string;
  size?: number;
  /** Shown in the middle, if the code is sparse enough to carry it */
  image?: string;
}): Promise<Blob> {
  const withLogo = !!image && data.length <= LOGO_LIMIT;
  const qr = new QRCodeStyling({
    width: size,
    height: size,
    data,
    margin: 14,
    image: withLogo ? image : undefined,
    imageOptions: { crossOrigin: "anonymous", margin: 4, imageSize: 0.3 },
    qrOptions: {
      // the same alphabet trick as in QRCode.tsx: it is what makes a long
      // list fit into one code
      mode: qrMode(data),
      // a picture covers modules: the code has to be able to lose them
      errorCorrectionLevel: withLogo
        ? "H"
        : data.length > LOGO_LIMIT
          ? "L"
          : "M",
    },
    dotsOptions: { color: ink, type: "rounded" },
    cornersSquareOptions: { color: ink, type: "extra-rounded" },
    cornersDotOptions: { color: ink, type: "dot" },
    backgroundOptions: { color: "#FFFFFF" },
  });
  return (await qr.getRawData("png")) as Blob;
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}
