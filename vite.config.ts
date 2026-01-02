import { defineConfig } from "vite";

export default defineConfig({
  optimizeDeps: {
    exclude: ["quickjs-emscripten"],
  },
  server: {
    headers: {
      "Cross-Origin-Opener-Policy": "same-origin",
      "Cross-Origin-Embedder-Policy": "require-corp",
    },
  },
});
