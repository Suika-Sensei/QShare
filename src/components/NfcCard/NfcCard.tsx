import { Icon } from "material-react";

export type ShareMode = "contactless" | "bluetooth";

const MODES: { id: ShareMode; label: string }[] = [
  { id: "contactless", label: "NFC" },
  { id: "bluetooth", label: "Bluetooth" },
];

/** Radar waves spreading from the edge of a relatively positioned parent */
export function RadarWaves() {
  return (
    <>
      {[0, 1, 2].map((i) => (
        <span
          key={i}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-[nfc-wave_2.4s_ease-out_infinite] rounded-full border-2 border-solid border-current opacity-0"
          style={{ animationDelay: `${i * 0.8}s` }}
        />
      ))}
    </>
  );
}

interface NfcCardProps {
  /** Mode currently shown in place of the QR code */
  active: ShareMode | null;
  onSelect: (mode: ShareMode) => void;
}

/** Picks how to hand the card over; the card itself does it, see CardBack */
export default function NfcCard({ active, onSelect }: NfcCardProps) {
  return (
    <div className="flex h-20 items-center justify-center px-6">
      <div className="relative flex h-14 items-center gap-1 rounded-full bg-[var(--md-sys-color-primary-container)] px-3 text-[var(--md-sys-color-on-primary-container)]">
        {MODES.map(({ id, label }, index) => (
          <div key={id} className="flex items-center gap-1">
            {index > 0 && <span className="h-5 w-px bg-current opacity-30" />}
            <button
              type="button"
              aria-label={label}
              aria-pressed={active === id}
              onClick={() => onSelect(id)}
              className={`flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-none p-0 transition-all duration-200 active:scale-[0.82] ${
                active === id
                  ? "bg-[var(--md-sys-color-primary)] text-(--md-sys-color-on-primary)"
                  : "bg-transparent text-inherit"
              }`}
            >
              <Icon name={id} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
