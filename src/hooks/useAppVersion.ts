import { getAppVersion } from "@/platform";
import { useEffect, useState } from "react";

/**
 * Hook to get the current application version from Tauri
 * @returns {string} The application version from tauri.conf.json
 */
export function useAppVersion() {
  const [version, setVersion] = useState("");

  useEffect(() => {
    getAppVersion().then(setVersion).catch(console.error);
  }, []);

  return version;
}
