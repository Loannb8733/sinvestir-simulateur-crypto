import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

export default defineConfig({
  resolve: {
    // Permet aux tests de résoudre les imports "@/..." (alias src/).
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    // Le moteur est pur (sans DOM) → environnement Node, rapide et déterministe.
    environment: "node",
    include: ["src/**/*.{test,spec}.ts"],
  },
});
