import { useCameraHole } from "@/hooks/useCameraHole";
import { useTranslation } from "react-i18next";
import { useState, useRef, useEffect } from "react";
import { Icon } from "material-react";
import { Button } from "@/components/ui";
import { ensureCameraPermission, isTauri } from "@/platform";
import { cancel, Format, scan } from "@tauri-apps/plugin-barcode-scanner";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";
import ScanResultSheet from "./ScanResultSheet";
import { type ScanResult } from "@/hooks/useScanHistory";
import { receiveShare } from "@/hooks/receiveShare";

// Only where the page reads the camera itself: phones use the system scanner,
// so the decoder is loaded on demand. It ships with the app, by default it
// would be fetched from a CDN
let decoder: Promise<typeof import("zxing-wasm/reader")> | undefined;
const loadDecoder = () =>
  (decoder ??= import("zxing-wasm/reader").then((zxing) => {
    zxing.prepareZXingModule({
      overrides: {
        locateFile: (path: string, prefix: string) =>
          path.endsWith(".wasm") ? wasmUrl : prefix + path,
      },
    });
    return zxing;
  }));

// On a phone the system's scanner reads dense codes much better than the page
// can. Elsewhere the camera stays in the page
const isNative = isTauri && /Android|iPhone|iPad/i.test(navigator.userAgent);

export default function ScanScreen({
  isActive = true,
}: {
  isActive?: boolean;
}) {
  const { t } = useTranslation();
  const [scanResult, setScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const scanIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const isActiveRef = useRef(isActive);
  // Goes up on every stop: a camera that was still starting must give up
  const session = useRef(0);
  const nativeRunning = useRef(false);
  const windowRef = useRef<HTMLDivElement>(null);
  useCameraHole(windowRef, showCamera && isNative);

  const startCamera = async () => {
    // Don't start if already running
    if (streamRef.current || nativeRunning.current) return;
    const current = ++session.current;

    try {
      setError(null);

      // Check if still active before starting
      if (!isActiveRef.current) return;

      const permissionState = await ensureCameraPermission();
      if (permissionState !== "granted") {
        setError(t("scan.permissionDenied", { status: permissionState }));
        return;
      }

      // Check again after async permission check
      if (!isActiveRef.current || current !== session.current) return;

      if (isNative) {
        startNative(current);
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        // the default is about 640x480: too coarse for a code with many contacts
        video: {
          facingMode: "environment",
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
      });

      // Check again after getting stream - stop it if no longer active
      if (!isActiveRef.current || current !== session.current) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      streamRef.current = stream;
      setShowCamera(true);

      // Wait for React to render video element
      setTimeout(() => {
        if (videoRef.current && isActiveRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current
            .play()
            .then(startAutoScan)
            .catch(() => {});
        }
      }, 100);
    } catch (err) {
      setError((err as Error).message || t("scan.cameraFailed"));
    }
  };

  const startNative = (current: number) => {
    nativeRunning.current = true;
    document.body.classList.add("native-scan");
    setShowCamera(true);
    scan({ windowed: true, formats: [Format.QRCode] })
      .then(({ content }) => {
        if (current !== session.current) return;
        stopCamera();
        showResult(content);
      })
      .catch((err) => {
        if (current !== session.current) return;
        stopCamera();
        setError(String(err?.message || err) || t("scan.cameraFailed"));
      });
  };

  const showResult = (text: string) => setScanResult(receiveShare(text));

  // Scan video frames for QR codes, one at a time
  const startAutoScan = async () => {
    const started = session.current;
    const { readBarcodes } = await loadDecoder();
    // switched off while the decoder was loading
    if (started !== session.current) return;

    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
    }

    if (!canvasRef.current) {
      canvasRef.current = document.createElement("canvas");
    }

    let frame = 0;
    let busy = false;
    const timer = setInterval(async () => {
      if (busy || !videoRef.current || !canvasRef.current) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d")!;

      if (video.videoWidth && video.videoHeight) {
        // only the square that is on screen. Frames take turns: a small one
        // smooths away the pixel grid of a monitor, a full one keeps the
        // detail of a dense code
        const side = Math.min(video.videoWidth, video.videoHeight);
        const size = frame++ % 2 ? side : Math.min(side, 600);
        canvas.width = size;
        canvas.height = size;
        context.drawImage(
          video,
          (video.videoWidth - side) / 2,
          (video.videoHeight - side) / 2,
          side,
          side,
          0,
          0,
          size,
          size,
        );

        const imageData = context.getImageData(
          0,
          0,
          canvas.width,
          canvas.height,
        );
        busy = true;
        const [code] = await readBarcodes(imageData, {
          formats: ["QRCode"],
          tryHarder: true,
        }).catch((err) => {
          console.error(err);
          return [];
        });
        busy = false;
        // the camera may have been switched off while the frame was read
        if (scanIntervalRef.current !== timer) return;

        if (code?.isValid) {
          stopCamera();
          showResult(code.text);
        }
      }
    }, 100);
    scanIntervalRef.current = timer;
  };

  const stopAutoScan = () => {
    if (scanIntervalRef.current) {
      clearInterval(scanIntervalRef.current);
      scanIntervalRef.current = null;
    }
  };

  const stopCamera = () => {
    session.current++;
    stopAutoScan();
    if (nativeRunning.current) {
      nativeRunning.current = false;
      document.body.classList.remove("native-scan");
      cancel().catch(() => {});
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  const handleReset = () => {
    setScanResult(null);
    setError(null);
    stopCamera();
    setTimeout(() => {
      if (isActiveRef.current) {
        startCamera();
      }
    }, 100);
  };

  // Start/stop camera based on isActive prop
  useEffect(() => {
    isActiveRef.current = isActive;

    if (isActive && !scanResult) {
      startCamera();
    } else {
      // Stop camera when tab is not active
      stopCamera();
    }

    return stopCamera;
  }, [isActive, scanResult]);

  return (
    <div className="flex flex-col items-center justify-center h-full p-8">
      <div className="flex flex-col items-center gap-4">
        {!showCamera && (
          <Icon
            name="qr_code_scanner"
            className="animate-[float_3s_ease-in-out_infinite] text-[96px] text-[var(--md-sys-color-primary)]"
          />
        )}

        <h2
          className={`text-[var(--md-sys-color-on-background)] text-2xl font-medium ${isActive ? "animate-[pop-in_450ms_cubic-bezier(0.2,0,0,1.3)_backwards]" : ""}`}
        >
          {t("scan.title")}
        </h2>

        {/* a window into the camera behind the page. The scanner reads the
            whole picture, not only what is seen here */}
        {showCamera && isNative && (
          <div
            ref={windowRef}
            className="h-[min(75vw,320px)] w-[min(75vw,320px)] rounded-3xl border-[3px] border-solid border-[var(--md-sys-color-primary)]"
          />
        )}

        {showCamera && !isNative && (
          <div className="relative w-full max-w-[300px] aspect-square rounded-xl overflow-hidden bg-[var(--md-sys-color-surface-container)]">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-[20%] border-[3px] border-[var(--md-sys-color-primary)] rounded-lg pointer-events-none" />
          </div>
        )}

        {!scanResult && !error && !showCamera && (
          <p
            className={`text-[var(--md-sys-color-on-surface-variant)] text-base text-center ${isActive ? "animate-[pop-in_450ms_cubic-bezier(0.2,0,0,1.3)_120ms_backwards]" : ""}`}
          >
            {t("scan.hint")}
          </p>
        )}

        {error && (
          <p className="text-[var(--md-sys-color-error)] text-sm text-center">
            {error}
          </p>
        )}

        {error && (
          <Button tone="neutral" icon="refresh" onClick={handleReset}>
            {t("scan.again")}
          </Button>
        )}
      </div>

      <ScanResultSheet result={scanResult} onRescan={handleReset} />
    </div>
  );
}
