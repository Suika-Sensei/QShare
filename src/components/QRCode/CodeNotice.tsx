import { Icon } from "material-react";

/**
 * What is shown in place of the code itself: nothing switched on yet, or
 * too much for one code. It sits on the white sheet where the modules
 * would be, so the colours are fixed instead of following the theme
 */
export default function CodeNotice({
  icon,
  title,
  hint,
  action,
  onAction,
}: {
  icon: string;
  title: string;
  hint?: string;
  /** Label of the one button under the text, when there is something to do */
  action?: string;
  onAction?: () => void;
}) {
  return (
    // the text is sized against the sheet it sits on, so it stays
    // readable whether the card is a small phone one or a full screen
    <div className="flex h-full w-full flex-col items-center justify-center gap-[3%] overflow-hidden p-[5%] text-center [container-type:inline-size]">
      <span
        className="flex aspect-square w-[26%] items-center justify-center rounded-full"
        style={{ backgroundColor: "#F1EFFA" }}
      >
        <Icon
          name={icon}
          filled
          style={{ color: "#5B4BC4", fontSize: "13cqw" }}
        />
      </span>
      <span
        className="text-balance font-semibold leading-tight"
        style={{ color: "#1F1B2E", fontSize: "8.5cqw" }}
      >
        {title}
      </span>
      {hint && (
        <span
          className="text-balance leading-snug"
          style={{ color: "#5F5A70", fontSize: "5.4cqw" }}
        >
          {hint}
        </span>
      )}
      {action && onAction && (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation(); // the card itself opens full screen
            onAction();
          }}
          className="mt-[2%] flex cursor-pointer items-center gap-1.5 rounded-full border-none px-[5%] py-[3%] font-medium shadow-sm transition-transform active:scale-95"
          style={{
            backgroundColor: "#5B4BC4",
            color: "#FFFFFF",
            fontSize: "5.6cqw",
          }}
        >
          <Icon name="arrow_downward" style={{ fontSize: "7cqw" }} />
          {action}
        </button>
      )}
    </div>
  );
}
