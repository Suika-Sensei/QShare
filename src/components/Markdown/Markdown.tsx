import ReactMarkdown from "react-markdown";
import { openLink } from "@/platform";

/** Only what makes sense in a few lines about a person: no pictures, no HTML */
const ALLOWED = [
  "p",
  "br",
  "strong",
  "em",
  "code",
  "a",
  "ul",
  "ol",
  "li",
  "blockquote",
  "h1",
  "h2",
  "h3",
];

/** Text with Markdown in the colours and sizes of the app */
export default function Markdown({
  children,
  className = "",
}: {
  children: string;
  className?: string;
}) {
  return (
    <div
      className={`break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0 ${className}`}
    >
      <ReactMarkdown
        allowedElements={ALLOWED}
        unwrapDisallowed
        components={{
          p: ({ node, ...props }) => <p className="my-1.5" {...props} />,
          h1: ({ node, ...props }) => (
            <p className="my-1.5 text-base font-semibold" {...props} />
          ),
          h2: ({ node, ...props }) => (
            <p className="my-1.5 text-base font-semibold" {...props} />
          ),
          h3: ({ node, ...props }) => (
            <p className="my-1.5 font-semibold" {...props} />
          ),
          ul: ({ node, ...props }) => (
            <ul className="my-1.5 list-disc pl-5 text-left" {...props} />
          ),
          ol: ({ node, ...props }) => (
            <ol className="my-1.5 list-decimal pl-5 text-left" {...props} />
          ),
          blockquote: ({ node, ...props }) => (
            <blockquote
              className="my-1.5 border-0 border-l-2 border-solid border-[var(--md-sys-color-primary)] pl-3 text-left opacity-90"
              {...props}
            />
          ),
          code: ({ node, ...props }) => (
            <code
              className="rounded-md bg-[var(--md-sys-color-surface-container-highest)] px-1.5 py-0.5 text-[0.9em]"
              {...props}
            />
          ),
          strong: ({ node, ...props }) => (
            <strong
              className="font-semibold text-[var(--md-sys-color-on-surface)]"
              {...props}
            />
          ),
          a: ({ node, href, children, ...props }) => (
            <a
              {...props}

              href={href}
              onClick={(event) => {
                // the app has no tabs: links open outside, in the browser
                event.preventDefault();
                event.stopPropagation();
                if (href) openLink(href);
              }}
              className="cursor-pointer text-[var(--md-sys-color-primary)] underline underline-offset-2"
            >
              {children}
            </a>
          ),
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
