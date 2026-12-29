import { defineConfig, fontProviders } from "astro/config"

export default defineConfig({
  site: "https://leowajda.github.io",
  base: "/zibaldone",
  trailingSlash: "always",
  fonts: [
    {
      provider: fontProviders.npm({ remote: false }),
      name: "Inter Variable",
      cssVariable: "--font-sans",
      weights: ["100 900"]
    },
    {
      provider: fontProviders.npm({ remote: false }),
      name: "OpenMono",
      cssVariable: "--font-mono",
      weights: [400, 700],
      styles: ["normal"],
      fallbacks: ["monospace"]
    }
  ],
  vite: { server: { fs: { allow: [".."] } } }
})
