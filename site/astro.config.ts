import { satteri } from "@astrojs/markdown-satteri"
import { defineConfig, fontProviders } from "astro/config"
import { theme } from "./src/theme"

export default defineConfig({
  site: "https://leowajda.github.io",
  base: "/zibaldone",
  trailingSlash: "always",
  // A link loads its page when the pointer is on it.
  prefetch: { prefetchAll: true },
  fonts: [
    // The fonts come from the installed package, not from the network.
    { provider: fontProviders.npm({ remote: false }), name: "Inter Variable", cssVariable: "--font-sans", weights: ["100 900"] },
    {
      provider: fontProviders.local(),
      name: "OpenMono",
      cssVariable: "--font-mono",
      fallbacks: ["monospace"],
      options: {
        variants: [
          { src: ["./src/assets/fonts/OpenMono-Regular.woff2"], weight: 400, style: "normal" },
          { src: ["./src/assets/fonts/OpenMono-Bold.woff2"], weight: 700, style: "normal" },
        ],
      },
    },
  ],
  markdown: {
    // A note keeps its own quotes and dashes.
    processor: satteri({ features: { smartPunctuation: false } }),
    shikiConfig: { theme },
  },
  // The picture of the first page is the picture of the README, outside this folder.
  vite: { server: { fs: { allow: [".."] } } },
})
