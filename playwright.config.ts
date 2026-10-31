import { defineConfig, devices } from "@playwright/test";

const PORT = process.env.PORT ?? "5180";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: `npm run dev -- --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    // Liga o manifest/PWA no modo dev só durante o E2E (ver vite.config.ts)
    env: { NATUS_E2E: "1" },
    timeout: 120_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
