import { defineConfig } from "@playwright/test";

const port = 3187;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./tests",
  testMatch: "**/*.spec.ts",
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL, browserName: "chromium", channel: process.env.CI ? undefined : "chrome" },
  webServer: {
    command: `pnpm start --port ${port}`,
    url: baseURL,
    timeout: 30_000,
  },
});
