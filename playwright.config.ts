import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  workers: 1,
  reporter: [["list"]],
  use: {
    baseURL: process.env.E2E_URL || "http://localhost:3140",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH },
  },
});
