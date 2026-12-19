import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://fabiseitz.de",
  output: "static",
  build: {
    format: "file",
  },
  trailingSlash: "ignore",
});
