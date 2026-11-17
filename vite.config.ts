import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { VitePWA } from "vite-plugin-pwa";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: "autoUpdate",

      manifest: {
        name: "Workouts",
        short_name: "Workouts",
        description: "Personal workout tracker",
        start_url: "/",
        scope: "/",
        display: "standalone",
        background_color: "#090a09",
        theme_color: "#090a09",
      },

      workbox: {
        globPatterns: ["**/*.{js,css,html,svg,png,webp,ico}"],
        navigateFallback: "/index.html",
      },
    }),
  ],

  optimizeDeps: {
    include: ["dexie", "jszip", "zod"],
  },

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
