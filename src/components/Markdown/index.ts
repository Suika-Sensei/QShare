import { createElement, lazy, Suspense, type ComponentProps } from "react";

// the Markdown reader is large and only needed where somebody wrote "about"
const Markdown = lazy(() => import("./Markdown"));

export default function LazyMarkdown(props: ComponentProps<typeof Markdown>) {
  return createElement(
    Suspense,
    { fallback: null },
    createElement(Markdown, props),
  );
}
