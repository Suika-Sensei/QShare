/**
 * Everything about this copy of QShare that is settings rather than code.
 *
 * One file holds it all: `.env` at the root of the repository (see
 * `.env.example`). Vite bakes the VITE_ lines in at build time, the
 * Android side reads the rest of the same file through Gradle
 */

/** Shown in the About card and the window title */
export const APP_NAME = import.meta.env?.VITE_APP_NAME || "QShare";

/** The "source code" row of the settings; empty hides it */
export const GITHUB_URL: string = import.meta.env?.VITE_GITHUB_URL || "";

/** The number Android counts builds with; shown next to the version */
export const APP_BUILD = __APP_BUILD__;

export { SHARE_ORIGIN, shareSites } from "./protocol/shareOrigin";
