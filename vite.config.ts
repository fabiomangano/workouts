import { readFileSync } from "node:fs";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as { version: string };

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      includeAssets: ["workouts-apple-touch-icon.png"],
      manifest: {
        name: "Workouts",
        short_name: "Workouts",
        description: "Personal workout tracker",
        start_url: "/",
        scope: "/",
        display: "standalone",
        orientation: "portrait-primary",
        background_color: "#090a09",
        theme_color: "#090a09",
        icons: [
          { src: "/workouts-icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/workouts-icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "/workouts-icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        importScripts: ["update-coordination.js"],
        clientsClaim: true,
        globIgnores: ["**/update-coordination.js"],
        globPatterns: ["**/*.{js,css,html,svg,png,webp,ico}", "images/{woman-squat,man-pullup,man-sitting}.jpg"],
        navigateFallback: "/index.html",
      },
    }),
  ],
  optimizeDeps: { include: ["dexie", "jszip", "react-dom/client", "zod"] },
  test: {
    include: ["src/**/*.test.ts"],
    browser: {
      enabled: true,
      provider: playwright(),
      headless: true,
      instances: [{ browser: "chromium" }, { browser: "webkit" }],
    },
  },
});
