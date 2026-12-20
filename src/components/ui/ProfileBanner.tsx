interface Props {
  /** Own picture; without it the waves of the app are drawn */
  image?: string;
  /** Height and other classes of the strip */
  className?: string;
  /** Extra classes of the picture, for example an entrance animation */
  contentClassName?: string;
}

/** The strip on top of a person's card */
export default function ProfileBanner({
  image,
  className = "",
  contentClassName = "",
}: Props) {
  return (
    <div
      className={`relative w-full shrink-0 overflow-hidden bg-(--md-sys-color-primary-container) ${className}`}
    >
      {image ? (
        <img
          src={image}
          alt=""
          className={`h-full w-full object-cover ${contentClassName}`}
        />
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 100 40"
          preserveAspectRatio="xMidYMid slice"
          className={`h-full w-full fill-(--md-sys-color-primary) ${contentClassName}`}
        >
          <circle cx="8" cy="6" r="16" opacity="0.18" />
          <circle cx="96" cy="4" r="20" opacity="0.14" />
          <path d="M0 26C22 16 42 34 64 26s28-6 36-2v16H0z" opacity="0.3" />
          <path d="M0 34c20-8 44 6 66-2s24-3 34-2v10H0z" opacity="0.35" />
        </svg>
      )}
    </div>
  );
}
