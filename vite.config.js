import { defineConfig, transformWithEsbuild } from "vite";
import { fileURLToPath } from "node:url";

const entryFile = fileURLToPath(new URL("./index.js", import.meta.url));
const normalizePath = (path) => path.replace(/\\/g, "/");

export default defineConfig({
  plugins: [
    {
      name: "jsx-in-index-js",
      enforce: "pre",
      transform(code, id) {
        if (normalizePath(id.split("?")[0]) !== normalizePath(entryFile)) return null;
        return transformWithEsbuild(code, id, { loader: "jsx" });
      }
    }
  ]
});
