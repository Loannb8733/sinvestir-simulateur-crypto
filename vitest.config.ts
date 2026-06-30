import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Le moteur est pur (sans DOM) → environnement Node, rapide et déterministe.
    environment: "node",
    include: ["src/**/*.{test,spec}.ts"],
  },
});
