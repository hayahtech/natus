/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import { VitePWA } from "vite-plugin-pwa";
import path from "path";

export default defineConfig({
  // @ts-expect-error vitest adds test to UserConfig at runtime
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: [path.resolve(__dirname, "./src/test/setup.ts")],
    // Testes nunca falam com o Supabase real; valores fictícios só para o client carregar (CI não tem .env)
    env: {
      VITE_SUPABASE_URL: "https://placeholder.supabase.co",
      VITE_SUPABASE_ANON_KEY: "placeholder-key",
    },
    exclude: ["**/node_modules/**", "**/dist/**", "**/e2e/**"],
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "::",
    port: 8080,
    hmr: { overlay: false },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: "autoUpdate",
      injectRegister: "auto",
      // Manifest no modo dev só no E2E; no dev normal o service worker atrapalha o HMR
      devOptions: { enabled: process.env.NATUS_E2E === "1" },
      includeAssets: ["favicon.png", "apple-touch-icon.png", "natus-mark.png"],
      workbox: {
        navigateFallback: "/index.html",
        // Arquivos de texto da raiz não são telas: o service worker não pode trocá-los pelo index.html
        navigateFallbackDenylist: [/^\/\.well-known\//, /^\/robots\.txt$/],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2}"],
        // favicon.png?v=N também deve sair do cache offline
        ignoreURLParametersMatching: [/^v$/, /^utm_/],
      },
      manifest: {
        name: "Natus — Gestão Financeira Pessoal",
        short_name: "Natus",
        description: "Aplicativo de gestão financeira pessoal",
        theme_color: "#0068a8",
        background_color: "#e1e4ea",
        display: "standalone",
        orientation: "portrait",
        start_url: "/",
        scope: "/",
        lang: "pt-BR",
        icons: [
          { src: "/natus-icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "/natus-icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "/natus-icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
        categories: ["finance", "productivity"],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
    dedupe: ["react", "react-dom"],
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ["react", "react-dom"],
          router: ["react-router-dom"],
          charts: ["recharts"],
          ui: ["@radix-ui/react-dialog", "@radix-ui/react-select", "@radix-ui/react-tabs"],
        },
      },
    },
  },
});
