// @ts-check
import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);

/**
 * @see https://playwright.dev/docs/test-configuration
 */
export default defineConfig({
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: isCI,
  /* Retry on CI only */
  retries: isCI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: isCI ? 1 : undefined,
  reporter: [['html', { open: 'never' }]],
  use: {
    /* Frontend (Vite). Requests to /api are proxied by Vite to the API on port 3001. */
    baseURL: 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [
    {
      /* API tests: only the `request` fixture, no browser. */
      name: 'api',
      testDir: './tests/api',
    },
    {
      name: 'e2e',
      testDir: './tests/e2e',
      use: { ...devices['Desktop Chrome'] },
    },
  ],

  /* Start the frontend and the API before the tests (`npm run dev` starts both). */
  webServer: {
    command: 'npm run dev',
    // Checked through the Vite proxy, so tests start only once both the
    // frontend (5173) and the backend (3001) are up.
    url: 'http://localhost:5173/api/health',
    reuseExistingServer: !isCI,
    timeout: 120_000,
  },
});
