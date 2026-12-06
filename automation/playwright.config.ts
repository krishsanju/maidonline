import { defineConfig, devices } from '@playwright/test';
import { env } from './utils/env';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: env.baseURL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'smoke', testDir: './tests/smoke', use: { ...devices['Desktop Chrome'] } },
    { name: 'e2e', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'] } },
    { name: 'api', testDir: './tests/api' },
  ],
  // Set WEB_SERVER_COMMAND to let Playwright start the app under test itself.
  webServer: env.webServerCommand
    ? { command: env.webServerCommand, url: env.baseURL, reuseExistingServer: !process.env.CI, timeout: 120_000 }
    : undefined,
});
