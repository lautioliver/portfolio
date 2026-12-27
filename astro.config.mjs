import amplify from "@aws-amplifygen3/adapter-astro";
import { defineConfig } from "astro/config";

export default defineConfig({
  adapter: amplify(),
  site: "https://lautioliver.com",
  trailingSlash: "ignore",
  devToolbar: { enabled: false },
  build: { inlineStylesheets: "never" },
  markdown: { shikiConfig: { theme: "github-dark-high-contrast" } },
});
