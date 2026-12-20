/// <reference types="vite/client" />
/// <reference types="vite-plugin-svgr/client" />

/** Set in vite.config.js */
declare const __DEBUG__: boolean;
/** Version from package.json */
declare const __APP_VERSION__: string;
/** The build number Android counts with (APP_BUILD in .env) */
declare const __APP_BUILD__: number;

interface ImportMetaEnv {
  /** Address of the site that opens shared contacts, e.g. https://qshare.example */
  readonly VITE_SHARE_URL?: string;
  /** Where a newer catalogue of networks is fetched from */
  readonly VITE_CATALOGUE_URL?: string;
  /** What the app calls itself */
  readonly VITE_APP_NAME?: string;
  /** The "source code" row of the settings; empty hides it */
  readonly VITE_GITHUB_URL?: string;
}
