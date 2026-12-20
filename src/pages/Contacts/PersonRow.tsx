import { Icon } from "material-react";
import { Avatar } from "@/components/ui";

export default function PersonRow({
  name,
  photo = "",
  subtitle,
  delay,
  onOpen,
}: {
  name: string;
  photo?: string;
  subtitle: string;
  delay: number;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      style={{ animationDelay: `${delay}ms` }}
      className="flex w-full min-w-0 animate-[card-rise_400ms_cubic-bezier(0.2,0,0,1.2)_backwards] cursor-pointer items-center gap-3 rounded-3xl border-none bg-[var(--md-sys-color-surface-container)] p-3 text-left text-[var(--md-sys-color-on-surface)] transition-transform duration-150 active:scale-[0.97]"
    >
      <Avatar photo={photo} name={name} size={48} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-base font-medium">{name}</span>
        <span className="block truncate text-xs text-[var(--md-sys-color-on-surface-variant)]">
          {subtitle}
        </span>
      </span>
      <Icon
        name="chevron_right"
        className="shrink-0 text-[var(--md-sys-color-on-surface-variant)]"
      />
    </button>
  );
}
