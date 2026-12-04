import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, fontProviders } from "astro/config";

export default defineConfig({
  site: "https://ado.fan",
  output: "static",
  trailingSlash: "ignore",
  markdown: { syntaxHighlight: false },
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
  server: {
    allowedHosts: ["localhost", "127.0.0.1", ".trycloudflare.com"],
  },
  fonts: [
    {
      name: "Inter",
      cssVariable: "--font-inter",
      provider: fontProviders.google(),
      weights: [400, 500, 600, 700],
      styles: ["normal"],
      subsets: ["latin"],
    },
    {
      name: "Gambarino",
      cssVariable: "--font-gambarino",
      provider: fontProviders.local(),
      fallbacks: ["serif"],
      options: {
        variants: [
          {
            weight: 400,
            style: "normal",
            src: [
              "./src/styles/fonts/gambarino/Gambarino-Regular.woff2",
              "./src/styles/fonts/gambarino/Gambarino-Regular.woff",
            ],
          },
        ],
      },
    },
  ],
});
