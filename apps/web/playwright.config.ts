import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, devices } from "@playwright/test";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const localChrome = "/home/princerathod695/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome";
const executablePath =
  process.env.PLAYWRIGHT_EXECUTABLE_PATH ??
  (fs.existsSync(localChrome) ? localChrome : undefined);

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  globalSetup: path.resolve(currentDir, "./tests/e2e/global-setup.ts"),
  use: {
    baseURL: "http://localhost:5174",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    launchOptions: executablePath ? { executablePath } : undefined,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "pnpm --filter @nocturne/api exec tsx src/server.ts",
      cwd: path.resolve(currentDir, "../.."),
      url: "http://localhost:4001/api/health",
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        NODE_ENV: "test",
        PORT: "4001",
        CORS_ORIGIN: "http://localhost:5174",
        BCRYPT_SALT_ROUNDS: "4",
      },
    },
    {
      command: "pnpm --filter @nocturne/web exec vite --port 5174",
      cwd: path.resolve(currentDir, "../.."),
      url: "http://localhost:5174",
      reuseExistingServer: false,
      timeout: 30_000,
      env: {
        VITE_PORT: "5174",
        VITE_PROXY_TARGET: "http://localhost:4001",
        VITE_API_BASE_URL: "/api",
      },
    },
  ],
});
