import { defineConfig } from "vite";

// Base is overridable from the CLI: `npm run build:portable` sets --base=./
// so the dist/ folder can be served from any sub-path or opened via a static host.
export default defineConfig({
  server: {
    host: true,
    port: 5173,
  },
  build: {
    outDir: "dist",
    assetsInlineLimit: 0, // keep bg.mp4 / images as real files, never inlined
  },
});
