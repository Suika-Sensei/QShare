import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Icon } from "material-react";
import { RadarWaves, type ShareMode } from "@/components/NfcCard";
import { nfcShare, nfcStatus, nfcStop, onNfcHandedOver } from "@/platform/nfc";
import {
  bleAdvertise,
  bleAsk,
  bleFetch,
  bleScan,
  bleStatus,
  bleStopAdvertising,
  bleStopScan,
  onBlePhone,
  onBleTaken,
  type BlePhone,
} from "@/platform/ble";
import { receiveShare } from "@/hooks/receiveShare";
import type { ScanResult } from "@/hooks/useScanHistory";
import ScanResultSheet from "../scan/ScanResultSheet";

/** What the back of the card is doing at the moment */
type State =
  | { kind: "off"; why: string }
  | { kind: "waiting" }
  | { kind: "done" }
  | { kind: "busy" }
  | { kind: "failed"; why: string };

/** The NFC side: the phone is a tag, the other one only has to touch it */
function useNfc(active: boolean, data: string) {
  const { t } = useTranslation();
  const [state, setState] = useState<State>({ kind: "busy" });

  useEffect(() => {
    if (!active) return undefined;
    let gone = false;
    let unlisten = () => {};
    (async () => {
      const status = await nfcStatus();
      if (gone) return;
      if (!status.supported) {
        return setState({ kind: "off", why: t("share.nfcUnsupported") });
      }
      if (!status.enabled) {
        return setState({ kind: "off", why: t("share.nfcOff") });
      }
      unlisten = await onNfcHandedOver(() => setState({ kind: "done" }));
      await nfcShare(data);
      if (!gone) setState({ kind: "waiting" });
    })();
    return () => {
      gone = true;
      unlisten();
      nfcStop();
    };
  }, [active, data, t]);

  return state;
}

/** The Bluetooth side: this phone offers its card and lists the others */
function useBluetooth(active: boolean, data: string, name: string) {
  const { t } = useTranslation();
  const [state, setState] = useState<State>({ kind: "busy" });
  const [phones, setPhones] = useState<BlePhone[]>([]);

  useEffect(() => {
    if (!active) return undefined;
    let gone = false;
    let unlisten = () => {};
    setPhones([]);
    (async () => {
      const status = await bleStatus();
      if (gone) return;
      if (!status.supported) {
        return setState({ kind: "off", why: t("share.bleUnsupported") });
      }
      if (!status.enabled) {
        return setState({ kind: "off", why: t("share.bleOff") });
      }
      if (!status.granted && !(await bleAsk())) {
        return setState({ kind: "off", why: t("share.bleNotAllowed") });
      }
      if (gone) return;
      unlisten = await onBlePhone((phone) =>
        setPhones((list) =>
          list.some((seen) => seen.address === phone.address)
            ? list.map((seen) =>
                seen.address === phone.address ? phone : seen,
              )
            : [...list, phone],
        ),
      );
      try {
        await bleAdvertise(data, name);
        await bleScan();
        if (!gone) setState({ kind: "waiting" });
      } catch (error) {
        if (!gone) setState({ kind: "failed", why: String(error) });
      }
    })();
    return () => {
      gone = true;
      unlisten();
      bleStopScan();
      bleStopAdvertising();
    };
  }, [active, data, name, t]);

  // somebody took this card: worth saying so
  useEffect(() => {
    if (!active) return undefined;
    let unlisten = () => {};
    onBleTaken(() => setState({ kind: "done" })).then((off) => {
      unlisten = off;
    });
    return () => unlisten();
  }, [active]);

  return { state, phones, setState };
}

/**
 * Back of the card: handing it over without a QR code, by touching the
 * phones together or over Bluetooth. A tap on the top returns to the code
 */
export default function CardBack({
  mode,
  shown,
  data,
  name,
  onClick,
}: {
  mode: ShareMode;
  shown: boolean;
  /** The same link the QR code holds */
  data: string;
  /** What to call this phone in somebody else's list */
  name: string;
  onClick: () => void;
}) {
  const { t } = useTranslation();
  const nfc = useNfc(shown && mode === "contactless", data);
  const ble = useBluetooth(shown && mode === "bluetooth", data, name);
  const [card, setCard] = useState<ScanResult | null>(null);

  const state = mode === "contactless" ? nfc : ble.state;
  const say =
    state.kind === "off" || state.kind === "failed"
      ? state.why
      : state.kind === "done"
        ? t("share.handedOver")
        : state.kind === "busy"
          ? t("share.starting")
          : mode === "contactless"
            ? t("share.holdTogether")
            : t("share.lookingAround");

  const take = async (phone: BlePhone) => {
    ble.setState({ kind: "busy" });
    try {
      setCard(receiveShare(await bleFetch(phone.address)));
      ble.setState({ kind: "done" });
    } catch (error) {
      ble.setState({ kind: "failed", why: String(error) });
    }
  };

  return (
    <div
      inert={!shown}
      className="absolute inset-0 flex flex-col items-center justify-center overflow-hidden rounded-[18%] bg-[linear-gradient(145deg,var(--md-sys-color-primary),color-mix(in_srgb,var(--md-sys-color-primary)_55%,black))] p-[6%] text-(--md-sys-color-on-primary) shadow-lg [-webkit-backface-visibility:hidden] [backface-visibility:hidden] [container-type:size] [transform:rotateY(180deg)]"
    >
      {/* Soft halo discs behind everything */}
      {[94, 76].map((size) => (
        <span
          key={size}
          aria-hidden="true"
          className="pointer-events-none absolute rounded-full bg-current opacity-[0.07]"
          style={{ width: `${size}cqw`, height: `${size}cqw` }}
        />
      ))}

      <button
        type="button"
        aria-label={t("share.showQr")}
        tabIndex={shown ? 0 : -1}
        onClick={onClick}
        className="relative flex aspect-square w-[34%] shrink-0 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 text-inherit"
      >
        {state.kind === "waiting" && <RadarWaves />}
        <div className="flex h-full w-full items-center justify-center rounded-full bg-[var(--md-sys-color-surface)] text-[var(--md-sys-color-primary)] shadow-xl">
          {/* Icon sets font-size inline, so only !important can resize it */}
          <Icon
            name={state.kind === "done" ? "check" : mode}
            className="text-[17cqw]!"
          />
        </div>
      </button>

      <p className="relative m-0 mt-[4cqh] max-w-[86%] text-center text-[5.2cqw] leading-snug opacity-90">
        {say}
      </p>

      {/* The phones nearby that are showing a card of their own */}
      {mode === "bluetooth" && ble.phones.length > 0 && (
        <div className="relative mt-[3cqh] flex max-h-[34cqh] w-full flex-col gap-[1.5cqh] overflow-y-auto px-[4%]">
          {ble.phones.map((phone) => (
            <button
              key={phone.address}
              type="button"
              onClick={() => take(phone)}
              className="flex cursor-pointer items-center gap-2 rounded-full border-none bg-white/15 px-3 py-[1.6cqh] text-left text-[4.6cqw] text-inherit transition-transform duration-150 active:scale-95"
            >
              <Icon name="smartphone" className="text-[5.5cqw]!" />
              <span className="min-w-0 flex-1 truncate">
                {phone.name || t("share.someonesPhone")}
              </span>
              <Icon name="download" className="text-[5.5cqw]!" />
            </button>
          ))}
        </div>
      )}

      <ScanResultSheet result={card} onRescan={() => setCard(null)} />
    </div>
  );
}
