import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";
import path from "path";
import { readFileSync } from "node:fs";
import { buildNumber, env as settings } from "./scripts/env.mjs";

const host = process.env.TAURI_DEV_HOST;

// material-react declares its icon fonts from a CDN. The app ships them itself
// (src/styles/icons.css), and the library is left as it is
const localIcons = {
  name: "local-icons",
  enforce: "pre",
  transform(code, id) {
    if (!/material-react\/styles\/fonts\.css/.test(id)) return;
    return code.replace(/@font-face\s*\{[^}]*cdn\.jsdelivr\.net[^}]*\}/g, "");
  },
};

// The list of networks is data the app reads at start, not part of the
// bundle: the site serves it at /networks.json, so adding a network there
// needs no new build. One file in the repo, copied into the build
const CATALOGUE = path.resolve(__dirname, "./src/data/socialNetworks.json");
const networksCatalogue = {
  name: "networks-catalogue",
  configureServer(server) {
    server.middlewares.use("/networks.json", (_request, response) => {
      response.setHeader("Content-Type", "application/json");
      response.end(readFileSync(CATALOGUE));
    });
  },
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "networks.json",
      source: readFileSync(CATALOGUE, "utf8"),
    });
  },
};

// https://vite.dev/config/
export default defineConfig(async ({ command }) => ({
  plugins: [localIcons, networksCatalogue, react(), svgr()],
  define: {
    // true for the dev server and `tauri build --debug`, false in release
    // straight from .env, not from package.json: npm reads that file before
    // apply-env has rewritten it, so it would be one run behind
    __APP_VERSION__: JSON.stringify(settings().APP_VERSION || "0.0.0"),
    // the number Android counts builds with, worked out from the same .env
    __APP_BUILD__: JSON.stringify(buildNumber(settings())),
    __DEBUG__: command === "serve" || process.env.TAURI_ENV_DEBUG === "true",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },

  // Vite options tailored for Tauri development and only applied in `tauri dev` or `tauri build`
  //
  // 1. prevent Vite from obscuring rust errors
  clearScreen: false,
  // 2. tauri expects a fixed port, fail if that port is not available
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
          protocol: "ws",
          host,
          port: 1421,
        }
      : undefined,
    watch: {
      // 3. tell Vite to ignore watching `src-tauri`
      ignored: ["**/src-tauri/**"],
    },
  },
}));
