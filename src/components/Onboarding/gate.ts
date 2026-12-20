import { createContext, useContext, useEffect } from "react";

/** A slide's setting tells the welcome screens whether it is finished */
export const GateContext = createContext<(blocked: boolean) => void>(() => {});

/**
 * Call from a slide's picture or setting: while `blocked`, the welcome
 * screens refuse to move on - no Next, no Skip, no swipe forward
 */
export function useBlockNext(blocked: boolean) {
  const report = useContext(GateContext);
  useEffect(() => {
    report(blocked);
    return () => report(false);
  }, [blocked, report]);
}
