import { defineConfig, devices } from "@playwright/test";

/** The same build with every feature flag on. Its tests end in `.flag.spec.ts`. */
const FLAGS_ON = "http://localhost:3001";
const flagged = "**/*.flag.spec.ts";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { baseURL: "http://localhost:3000", trace: "retain-on-failure" },
  projects: [
    { name: "desktop", testIgnore: flagged, use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", testIgnore: flagged, use: { ...devices["Pixel 7"] } },
    {
      name: "flags desktop",
      testMatch: flagged,
      use: { ...devices["Desktop Chrome"], baseURL: FLAGS_ON },
    },
    { name: "flags mobile", testMatch: flagged, use: { ...devices["Pixel 7"], baseURL: FLAGS_ON } },
  ],
  webServer: [
    {
      command: "uv run uvicorn app.main:app --port 8000",
      cwd: "../api",
      url: "http://localhost:8000/ready",
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "pnpm start",
      url: "http://localhost:3000",
      env: { ENABLE_IMAGE_CAROUSEL: "false" },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: "pnpm start",
      url: FLAGS_ON,
      env: { PORT: "3001", APP_URL: FLAGS_ON, ENABLE_IMAGE_CAROUSEL: "true" },
      reuseExistingServer: !process.env.CI,
    },
  ],
});
