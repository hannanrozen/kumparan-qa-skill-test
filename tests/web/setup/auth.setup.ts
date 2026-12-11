import fs from 'node:fs';
import { test, expect } from '@playwright/test';
import { ACCOUNTS_FILE, AUTH_FILE, loadAccounts } from '../fixtures/auth';
import { LoginPage } from '../pages';

/**
 * One-time, human-in-the-loop login (run with `npm run auth:save`, headed).
 *
 * kumparan protects the login form with Cloudflare Turnstile. The test fills the credentials
 * from test-data/accounts.json, then waits for the tester to finish the Turnstile check
 * (if shown) and press "Masuk". The resulting session is saved to .auth/user.json and reused
 * by every authenticated test, so the challenge is never automated or bypassed.
 */
test('save authenticated session', async ({ page }) => {
  test.setTimeout(11 * 60_000);
  expect(fs.existsSync(ACCOUNTS_FILE), 'Create test-data/accounts.json from accounts.example.json').toBe(true);
  const { valid } = loadAccounts();

  const login = new LoginPage(page, false);
  await login.goto();
  await login.fill(valid.email, valid.password);

  console.log('\n>>> ACTION NEEDED: tick "Verify you are human" in the browser window (10 min limit).\n');
  // Click automatically as soon as Turnstile enables the button; the tester may also click it.
  await login.submit.click({ timeout: 10 * 60_000 }).catch(() => {});
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 60_000 });

  // guest header shows a "Masuk" link; it disappears once the session is active
  await expect(page.locator('header').getByRole('link', { name: 'Masuk', exact: true })).toHaveCount(0, { timeout: 30_000 });
  await page.context().storageState({ path: AUTH_FILE });
  console.log(`Session saved to ${AUTH_FILE}`);
});
