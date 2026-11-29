import fs from 'node:fs';
import type { Browser } from '@playwright/test';
import path from 'node:path';

/** Saved session produced by `npm run auth:save`. Never committed (see .gitignore). */
export const AUTH_FILE = path.resolve(__dirname, '../../../.auth/user.json');
export const ACCOUNTS_FILE = path.resolve(__dirname, '../../../test-data/accounts.json');

export type Accounts = {
  valid: { email: string; password: string };
  invalid: { unregisteredEmail: string; wrongPassword: string };
};

export const hasSavedSession = () => fs.existsSync(AUTH_FILE);
export const NO_SESSION_REASON =
  'No saved session. Put credentials in test-data/accounts.json and run `npm run auth:save` once.';

export function loadAccounts(): Accounts {
  const file = fs.existsSync(ACCOUNTS_FILE)
    ? ACCOUNTS_FILE
    : path.resolve(__dirname, '../../../test-data/accounts.example.json');
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

/**
 * Asks kumparan whether the saved session is still accepted (FindCurrentUser without "Unauthenticated").
 * Tokens expire or rotate, so a stale .auth/user.json must skip logged-in tests instead of failing them.
 */
export async function isSessionAccepted(browser: Browser): Promise<boolean> {
  if (!hasSavedSession()) return false;
  const ctx = await browser.newContext({ storageState: AUTH_FILE });
  try {
    const page = await ctx.newPage();
    const current = page
      .waitForResponse((r) => /graphql/.test(r.url()) && (r.request().postData() ?? '').includes('FindCurrentUser'), { timeout: 30_000 })
      .then((r) => r.text())
      .catch(() => '');
    await page.goto('https://kumparan.com/', { waitUntil: 'load' });
    const body = await current;
    return body.includes('FindCurrentUser') && !body.includes('Unauthenticated');
  } finally {
    await ctx.close();
  }
}

export const EXPIRED_SESSION_REASON =
  'Saved session is no longer accepted by kumparan (expired/rotated). Re-export it: see README "Account".';
