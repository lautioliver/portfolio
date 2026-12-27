import amplify from "@aws-amplifygen3/adapter-astro";
import { defineConfig, passthroughImageService } from "astro/config";

export default defineConfig({
  adapter: amplify(),
  site: "https://lautioliver.com",
  trailingSlash: "ignore",
  devToolbar: { enabled: false },
  // Closes /_image, which the adapter would open to resize any image of the site.
  image: { endpoint: { entrypoint: "./src/image-endpoint.ts" }, service: passthroughImageService() },
  build: { inlineStylesheets: "never" },
  markdown: { shikiConfig: { theme: "github-dark-high-contrast" } },
});
