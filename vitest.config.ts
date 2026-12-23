import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["packages/**/*.test.{ts,tsx}", "tests/**/*.test.ts"],
    environment: "jsdom",
    // The defaults (5 s and 10 s) fail sound tests on a busy machine: some compile or render on the server.
    testTimeout: 30_000,
    hookTimeout: 120_000,
  },
});
