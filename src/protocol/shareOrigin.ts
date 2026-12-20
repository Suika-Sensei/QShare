/**
 * The site that opens shared contacts for people without the app
 * (VITE_SHARE_URL=https://example.com in .env). Not set: the code is made for
 * the app only, so there is no address that could point at somebody else
 */
export const SHARE_ORIGIN: string | undefined =
  import.meta.env?.VITE_SHARE_URL || undefined;

/** Links of these sites are read as QShare codes: ours and the open one */
export const shareSites = (): string[] =>
  [SHARE_ORIGIN, globalThis.location?.href].filter(
    (site): site is string => !!site && /^https?:/i.test(site),
  );
