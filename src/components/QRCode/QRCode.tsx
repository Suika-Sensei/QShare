import { CSSProperties, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import QRCodeStyling, {
  DotType,
  CornerSquareType,
  CornerDotType,
  ErrorCorrectionLevel,
} from "qr-code-styling";
import { qrFits, qrMode } from "./mode";
import CodeNotice from "./CodeNotice";

interface DotsOptions {
  color?: string;
  type?: DotType;
}

interface CornersSquareOptions {
  type?: CornerSquareType;
  color?: string;
}

interface CornersDotOptions {
  type?: CornerDotType;
  color?: string;
}

interface BackgroundOptions {
  color?: string;
}

interface ImageOptions {
  crossOrigin?: string;
  margin?: number;
}

interface QRCodeProps {
  /** The data to encode in the QR code */
  data: string;
  /** Width of the QR code */
  width?: number;
  /** Height of the QR code */
  height?: number;
  /** Optional logo image URL to display in center */
  image?: string;
  /** Customization for QR dots */
  dotsOptions?: DotsOptions;
  /** Customization for corner squares */
  cornersSquareOptions?: CornersSquareOptions;
  /** Customization for corner dots */
  cornersDotOptions?: CornersDotOptions;
  /** Background customization */
  backgroundOptions?: BackgroundOptions;
  /** Image/logo customization */
  imageOptions?: ImageOptions;
  style?: CSSProperties;
}

export default function QRCode({
  data,
  width = 300,
  height = 300,
  image,
  dotsOptions = {
    color: "#000000",
    type: "rounded",
  },
  cornersSquareOptions = {
    type: "extra-rounded",
    color: "#000000",
  },
  cornersDotOptions = {
    type: "dot",
    color: "#000000",
  },
  backgroundOptions = {
    color: "#ffffff",
  },
  imageOptions = {
    crossOrigin: "anonymous",
    margin: 20,
  },
}: QRCodeProps) {
  // A picture in the middle covers modules, so the code must be able to
  // lose them. Without one "M" is enough and keeps the code sparse, and
  // very long lists need "L" to stay readable
  const level = (image ? "H" : data.length > 900 ? "L" : "M") as
    ErrorCorrectionLevel;
  const qrOptions = {
    errorCorrectionLevel: level,
    // our own alphabet is the one a QR packs tightest: say so, or the
    // library falls back to bytes and a long list stops fitting at all
    mode: qrMode(data),
  };
  // the small modules of a dense code must stay square to be told apart
  const dots =
    data.length > 900
      ? { ...dotsOptions, type: "square" as const }
      : dotsOptions;

  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);
  const qrCodeRef = useRef<QRCodeStyling | null>(null);
  // where the drawing currently hangs: the box is thrown away and built
  // again whenever the card swaps the code for a notice, and the drawing
  // then stays in the old, detached one unless it is hung up again
  const hostRef = useRef<HTMLElement | null>(null);
  // bigger than any QR code: drawing it would throw and take the app down
  const [tooBig, setTooBig] = useState(!qrFits(data, level));

  useEffect(() => {
    const fits = qrFits(data, level);
    if (!fits) console.warn("QR code too big:", data.length, "characters");
    setTooBig(!fits);
  }, [data, level]);

  // One effect for both: a code that was too big a moment ago has no
  // drawing yet, so the first good data has to create it, not only update it
  useEffect(() => {
    if (tooBig) return;
    const options = {
      width,
      height,
      data,
      image,
      dotsOptions: dots,
      backgroundOptions,
      imageOptions,
      cornersSquareOptions,
      cornersDotOptions,
      qrOptions,
    };
    // a code the library cannot draw must not take the screen down with it
    try {
      if (!qrCodeRef.current) {
        // canvas, not svg: an svg code is one element per module, which is
        // thousands of nodes a phone then has to lay out and paint
        qrCodeRef.current = new QRCodeStyling({ ...options, type: "canvas" });
      } else {
        qrCodeRef.current.update(options);
      }
      if (ref.current && hostRef.current !== ref.current) {
        qrCodeRef.current.append(ref.current);
        hostRef.current = ref.current;
      }
    } catch (error) {
      console.error(error);
      setTooBig(true);
    }
  }, [
    tooBig,
    data,
    image,
    width,
    height,
    dotsOptions,
    backgroundOptions,
    imageOptions,
    cornersSquareOptions,
    cornersDotOptions,
  ]);

  if (tooBig) {
    return (
      <CodeNotice
        icon="error"
        title={t("share.tooBig")}
        hint={t("share.tooBigHint")}
      />
    );
  }

  return <div ref={ref} className="flex items-center justify-center" />;
}
