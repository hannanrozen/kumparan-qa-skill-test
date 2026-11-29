import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;

/**
 * Projects
 * - desktop-chrome / mobile-android / mobile-iphone : Task B (hand-written web tests)
 * - agent-desktop / agent-mobile                    : Task C (tests generated with Playwright Agents)
 * - logout                                          : destructive session test, run on demand only
 * - api                                             : Task D (GraphQL)
 *
 * Note: Playwright's built-in device descriptors ship a regular Chrome user agent.
 * kumparan serves a different markup (no data-qa-id) to the default "HeadlessChrome"
 * UA, so every web project must spread a device descriptor.
 * mobile-iphone runs the iPhone viewport/UA on Chromium because WebKit needs OS
 * libraries that are not installed on the test machine (see docs/automation-strategy.md).
 */
export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 1,
  // Production site: keep the load polite and lower the chance of rate limiting.
  workers: process.env.WORKERS ? Number(process.env.WORKERS) : 2,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.BASE_URL ?? 'https://kumparan.com',
    actionTimeout: 15_000,
    navigationTimeout: 45_000,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off', // traces already contain a screencast; video doubles memory use
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    testIdAttribute: 'data-qa-id',
    // Requests from service workers bypass page.route; blocking SWs keeps the write guard airtight.
    serviceWorkers: 'block',
  },
  projects: [
    {
      // Manual, headed, one-time login that stores .auth/user.json (npm run auth:save)
      name: 'auth-save',
      testDir: './tests/web/setup',
      testMatch: /auth\.setup\.ts/,
      retries: 0,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 }, headless: false },
    },
    {
      name: 'desktop-chrome',
      testDir: './tests/web/specs',
      testIgnore: /logout\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'mobile-android',
      testDir: './tests/web/specs',
      testIgnore: /logout\.spec\.ts/,
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'mobile-iphone',
      testDir: './tests/web/specs',
      testIgnore: /logout\.spec\.ts/,
      use: { ...devices['iPhone 14'], browserName: 'chromium' },
    },
    {
      name: 'logout',
      testDir: './tests/web/specs',
      testMatch: /logout\.spec\.ts/,
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'agent-desktop',
      testDir: './tests/agent',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'agent-mobile',
      testDir: './tests/agent',
      use: { ...devices['Pixel 7'] },
    },
    {
      name: 'api',
      testDir: './tests/api/specs',
      use: { baseURL: process.env.GRAPHQL_URL ?? 'https://graphqlzero.almansi.me' },
    },
  ],
});
