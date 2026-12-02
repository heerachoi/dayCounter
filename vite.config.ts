import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { VitePWA } from "vite-plugin-pwa";

const YEAR = 60 * 60 * 24 * 365;

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.svg", "icon.svg", "apple-touch-icon.png"],
      manifest: {
        name: "주야비휴",
        short_name: "주야비휴",
        description: "주야비휴 — 주주야야비휴 날짜별 주간/야간/비번/휴무 달력",
        lang: "ko",
        theme_color: "#ebe4d6",
        background_color: "#ebe4d6",
        display: "standalone",
        start_url: "/",
        scope: "/",
        icons: [
          {
            src: "pwa-192.png",
            sizes: "192x192",
            type: "image/png",
          },
          {
            src: "pwa-512.png",
            sizes: "512x512",
            type: "image/png",
          },
          {
            src: "pwa-512-maskable.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
          },
        ],
      },
      workbox: {
        globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
        navigateFallback: "index.html",
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-stylesheets",
              expiration: { maxEntries: 10, maxAgeSeconds: YEAR },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "google-fonts-webfonts",
              expiration: { maxEntries: 20, maxAgeSeconds: YEAR },
            },
          },
          {
            urlPattern:
              /^https:\/\/cdn\.jsdelivr\.net\/gh\/orioncactus\/pretendard@.*/i,
            handler: "CacheFirst",
            options: {
              cacheName: "pretendard-font",
              expiration: { maxEntries: 20, maxAgeSeconds: YEAR },
            },
          },
        ],
      },
    }),
  ],
});
