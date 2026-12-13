import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

export default defineConfig({
  base: process.env.BASE || "/",
  plugins: [
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: false,
      manifest: {
        name: "Gym Hosni — Upper/Lower 4 días",
        short_name: "Gym Hosni",
        description: "Rutina Upper/Lower con seguimiento semanal de kg y repeticiones",
        lang: "es",
        display: "standalone",
        orientation: "portrait",
        background_color: "#06080D",
        theme_color: "#06080D",
        icons: [
          { src: "icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "icon-512.png", sizes: "512x512", type: "image/png" },
          { src: "icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
        ]
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,png,jpg,webmanifest}"],
        cleanupOutdatedCaches: true,
        navigateFallback: "index.html"
      }
    })
  ],
  build: { sourcemap: false, target: "es2020" }
});
