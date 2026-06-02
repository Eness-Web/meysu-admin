import { defineConfig } from "vitest/config";
import { resolve } from "path";

export default defineConfig({
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
    testTimeout: 120000,
    hookTimeout: 120000,
    setupFiles: [resolve(__dirname, "tests/helpers/env.ts")],
  },
  resolve: {
    alias: {
      "@": resolve(__dirname, "src"),
    },
  },
});

