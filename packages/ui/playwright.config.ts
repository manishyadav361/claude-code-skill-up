import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  use: { ...devices["Desktop Chrome"], baseURL: "http://localhost:6007" },
  webServer: {
    command: "pnpm exec vite preview --outDir storybook-static --port 6007 --strictPort",
    url: "http://localhost:6007",
  },
});
