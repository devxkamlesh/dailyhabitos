import { defineConfig, devices } from '@playwright/test'

/** Run `npm run build` first: these tests use the built app. */
export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: 2,
  reporter: 'list',
  use: {
    baseURL: 'http://localhost:3100',
    timezoneId: 'Asia/Kolkata',
    // Only the phone tests want it. Elsewhere it would answer some requests before the test can.
    serviceWorkers: 'block',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // The Chrome on this computer, with an empty profile of its own, so there is no browser to download.
  projects: [{ name: 'chrome', use: { ...devices['Desktop Chrome'], channel: 'chrome' } }],
  webServer: {
    command: 'node tests/e2e/server.js',
    url: 'http://localhost:3100/login',
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
})
