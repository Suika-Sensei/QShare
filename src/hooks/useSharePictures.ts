import { useEffect, useState } from "react";
import { bare } from "@/protocol/pictureData";
import type { SharePictures } from "@/protocol/qshareProtocol";

/**
 * A QR code holds about 3 KB in all, so the pictures travel as tiny copies.
 * Each tier is tried from its largest size down until the bytes fit
 */
interface Tier {
  /** The most the picture may weigh */
  bytes: number;
  sizes: [width: number, height: number][];
}

const QUALITIES = [0.65, 0.5, 0.35, 0.2];

// A busy picture needs the small sizes even in the upper tier
const PHOTO: Tier[] = [
  {
    bytes: 750,
    sizes: [
      [80, 80],
      [64, 64],
      [56, 56],
      [48, 48],
      [40, 40],
      [32, 32],
      [24, 24],
    ],
  },
  {
    bytes: 400,
    sizes: [
      [48, 48],
      [40, 40],
      [32, 32],
      [24, 24],
      [16, 16],
    ],
  },
];
const BANNER: Tier[] = [
  {
    bytes: 550,
    sizes: [
      [180, 60],
      [150, 50],
      [120, 40],
      [96, 32],
      [72, 24],
      [48, 16],
    ],
  },
  {
    bytes: 300,
    sizes: [
      [96, 32],
      [72, 24],
      [48, 16],
      [36, 12],
    ],
  },
];

const load = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });

/** Bytes behind a base64 data URL */
const weight = (url: string) =>
  Math.floor(((url.length - url.indexOf(",") - 1) * 3) / 4);

function shrink(image: HTMLImageElement, { bytes, sizes }: Tier) {
  const canvas = document.createElement("canvas");
  for (const [width, height] of sizes) {
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, width, height);
    for (const quality of QUALITIES) {
      let url = canvas.toDataURL("image/webp", quality);
      // an engine that can't write WebP answers with a PNG
      if (!url.startsWith("data:image/webp"))
        url = canvas.toDataURL("image/jpeg", quality);
      url = bare(url);
      if (weight(url) <= bytes) return url;
    }
  }
  return undefined;
}

export async function sharePictures(photo: string, banner: string): Promise<SharePictures[]> {
  const [face, strip] = await Promise.all(
    [photo, banner].map((src) =>
      src ? load(src).catch(() => undefined) : undefined,
    ),
  );
  const small = face && shrink(face, PHOTO[1]);
  // best first: the encoder takes the first one that leaves the code readable
  return [
    {
      photo: face && shrink(face, PHOTO[0]),
      banner: strip && shrink(strip, BANNER[0]),
    },
    { photo: small, banner: strip && shrink(strip, BANNER[1]) },
    { photo: small },
  ];
}

const NONE: SharePictures[] = [];

/** Tiny copies of the photo and banner, ready to be put into a code */
export function useSharePictures(photo: string, banner: string) {
  const [made, setMade] = useState({ photo: "", banner: "", list: NONE });

  useEffect(() => {
    if (!photo && !banner) return;
    let stale = false;
    sharePictures(photo, banner).then(
      (list) => !stale && setMade({ photo, banner, list }),
    );
    return () => {
      stale = true;
    };
  }, [photo, banner]);

  // never somebody else's face while the new one is being made
  return made.photo === photo && made.banner === banner ? made.list : NONE;
}
