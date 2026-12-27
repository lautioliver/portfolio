import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://lautioliver.com",
  trailingSlash: "always",
  devToolbar: { enabled: false },
  markdown: { shikiConfig: { theme: "github-dark-high-contrast" } },
});
