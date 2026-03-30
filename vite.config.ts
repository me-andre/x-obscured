import { resolve } from "node:path";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      formats: ["es", "iife"],
      name: "XObscured",
      fileName: (format) => format === "es" ? "x-obscured.js" : "x-obscured.iife.js",
    },
    minify: "oxc",
    target: "es2022",
    sourcemap: true,
  },
});
