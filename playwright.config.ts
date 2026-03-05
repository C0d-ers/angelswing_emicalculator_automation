import { defineConfig, devices } from '@playwright/test';

/**
 * Playwright configuration for AngelSwing EMI Calculator.
 * @see https://playwright.dev/docs/test-configuration
 *
 * Tip: Use page.goto(url, { waitUntil: 'domcontentloaded' }) so navigation
 * returns when the DOM is ready instead of waiting for all ads/analytics (faster).
 */
export default defineConfig({
  testDir: './tests',
  timeout: 120_000, // 2 minutes per test (e.g. for slow page loads)
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } }
  ],
  /* Optional: run your local dev server before starting tests */
  // webServer: {
  //   command: 'npm run dev',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
