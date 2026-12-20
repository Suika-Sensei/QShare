import type { ScanResult } from "@/hooks/useScanHistory";

const BOX =
  "m-0 max-h-48 select-text overflow-auto whitespace-pre-wrap break-all rounded-2xl bg-black/80 p-3 font-mono text-[11px] leading-4 text-green-300";

const pretty = (text: string) => {
  try {
    return JSON.stringify(JSON.parse(text), null, 1);
  } catch {
    return text;
  }
};

/** Debug builds: what exactly was in the scanned code. Not translated */
export default function RawData({ result }: { result: ScanResult }) {
  const { raw = "", text, ...rest } = result;
  return (
    <details className="shrink-0 rounded-3xl bg-[var(--md-sys-color-surface-container-high)] px-4 py-3 text-sm text-[var(--md-sys-color-on-surface)]">
      <summary className="cursor-pointer font-medium">
        Raw data · {raw.length} chars
      </summary>
      <p className="mb-1 mt-3 text-xs opacity-70">Code text</p>
      <pre className={BOX}>{raw || "(not kept for this scan)"}</pre>
      <p className="mb-1 mt-3 text-xs opacity-70">Decoded</p>
      <pre className={BOX}>
        {JSON.stringify(
          rest,
          // pictures would flood the view
          (_, v) =>
            typeof v === "string" && v.startsWith("data:")
              ? `${v.slice(0, 30)}… (${v.length} chars)`
              : v,
          1,
        )}
        {"\n"}
        {pretty(text)}
      </pre>
    </details>
  );
}
