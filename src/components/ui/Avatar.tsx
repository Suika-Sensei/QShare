import { Icon } from "material-react";

/** The round photo, big, with the button to change it */
export default function Avatar({
  photo,
  name,
  size,
  className = "",
}: {
  photo: string;
  name: string;
  size: number;
  className?: string;
}) {
  const letter = name.trim().charAt(0).toUpperCase();
  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[var(--md-sys-color-primary-container)] text-[var(--md-sys-color-on-primary-container)] ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.4 }}
    >
      {photo ? (
        <img src={photo} alt="" className="h-full w-full object-cover" />
      ) : letter ? (
        letter
      ) : (
        <Icon name="person" size={size * 0.5} />
      )}
    </span>
  );
}
