import { defineConfig, devices } from "@playwright/test";

const fakeCamera = ["--use-fake-ui-for-media-stream", "--use-fake-device-for-media-stream"];

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: { baseURL: "http://localhost:5173", trace: "retain-on-failure", screenshot: "only-on-failure", permissions: ["camera"] },
  webServer: { command: "npm run dev -- --port 5173", url: "http://localhost:5173", reuseExistingServer: true },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], launchOptions: { args: fakeCamera } } },
    { name: "phone", use: { ...devices["Pixel 7"], launchOptions: { args: fakeCamera } } },
  ],
});
