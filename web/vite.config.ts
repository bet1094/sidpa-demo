import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/sidpa-demo/",
  build: { target: "es2022", chunkSizeWarningLimit: 900 },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    setupFiles: ["src/prueba-idioma.ts"],
    testTimeout: 20000, // las suites de DOM (Plot sobre 1.567 unidades) tardan varios segundos en jsdom
  },
});
