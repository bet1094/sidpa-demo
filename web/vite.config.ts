import { defineConfig } from "vitest/config";

export default defineConfig({
  base: "/sidpa-demo/",
  build: { target: "es2022", chunkSizeWarningLimit: 900 },
  test: { environment: "jsdom", include: ["src/**/*.test.ts"] },
});
