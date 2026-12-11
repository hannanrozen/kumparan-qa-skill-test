// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';

test.describe('Login (guest)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-LOGIN-01 Login page renders all controls', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByPlaceholder('Email', { exact: true })).toBeVisible();
    await expect(page.getByPlaceholder('Password', { exact: true })).toBeVisible();
    await expect(page.getByTestId('btn-save')).toBeVisible();
    await expect(page.getByTestId('btn-login-fb')).toBeVisible();
    await expect(page.getByTestId('btn-login-google')).toBeVisible();
    await expect(page.getByTestId('btn-login-phone')).toBeVisible();
    await expect(page.getByTestId('btn-forgot-password')).toBeVisible();
    await expect(page.getByText('Daftar Sekarang!', { exact: true })).toBeVisible();
    await expect(page.getByText(/Login dulu biar bisa komen/)).toBeVisible();
  });

  test('AG-LOGIN-02 Invalid email format shows error and keeps Masuk disabled', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    await page.getByPlaceholder('Email', { exact: true }).fill('bukan-email');
    await page.getByPlaceholder('Password', { exact: true }).fill('abc');
    await page.getByPlaceholder('Email', { exact: true }).blur();
    await expect(page.getByText('Format email salah')).toBeVisible();
    await expect(page.getByTestId('btn-save')).toBeDisabled();
  });

  test('AG-LOGIN-03 Empty fields keep Masuk disabled (boundary)', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    await page.getByPlaceholder('Email', { exact: true }).fill('user@example.com');
    await page.getByPlaceholder('Password', { exact: true }).fill('Password123');
    await page.getByPlaceholder('Email', { exact: true }).fill('');
    await expect(page.getByTestId('btn-save')).toBeDisabled();
    await expect(page.getByPlaceholder('Email', { exact: true })).toHaveValue('');
    await page.getByPlaceholder('Password', { exact: true }).fill('');
    await expect(page.getByTestId('btn-save')).toBeDisabled();
  });

  test('AG-LOGIN-04 Valid-format credentials do not enable submit without Turnstile', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    // Fake data; btn-save and Turnstile are never touched.
    await page.getByPlaceholder('Email', { exact: true }).fill('user@example.com');
    await page.getByPlaceholder('Password', { exact: true }).fill('Password123');
    await expect(page.getByTestId('btn-save')).toBeDisabled();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('AG-LOGIN-05 Password visibility toggle', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    const password = page.getByPlaceholder('Password', { exact: true });
    await password.fill('Secret123');
    // the icon's data-qa-id is "eye-off" while hidden and flips to "eye" while shown
    await page.locator('button:has([data-qa-id="eye-off"])').click();
    await expect(password).toHaveAttribute('type', 'text');
    await expect(password).toHaveValue('Secret123');
    await page.locator('button:has([data-qa-id="eye"])').click();
    await expect(password).toHaveAttribute('type', 'password');
  });

  test('AG-LOGIN-06 Secondary links navigate (guest login entry points)', async ({ page }) => {
    // header "Masuk" and "Buat Tulisan" both lead a guest to login
    for (const name of ['Masuk', 'Buat Tulisan']) {
      await page.goto('/', { waitUntil: 'load' });
      await page.locator('header').getByRole('link', { name, exact: true }).click();
      await expect(page, `${name} should lead to login`).toHaveURL(/\/login/);
    }

    await page.goto('/login', { waitUntil: 'load' });
    await page.getByText('Daftar Sekarang!', { exact: true }).click();
    await expect(page).toHaveURL(/\/register/);

    await page.goto('/login', { waitUntil: 'load' });
    await page.getByTestId('btn-forgot-password').click();
    await expect(page).toHaveURL(/forgot-password/);
  });
});
