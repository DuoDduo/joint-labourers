import { defineConfig, devices } from "@playwright/test";

// Runs against a site that is already up (dev, `next start`, or the static preview).
// Locally: start the API and `pnpm dev`, then `pnpm test:e2e`.
const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000, // axe over the 168-cell prayer grid is slow on a dev server
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  expect: { timeout: 15_000 }, // dev server compiles routes on first visit
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
});
