// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';

test.describe('Login (guest)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-LOGIN-01 Login page renders all controls', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByTestId('input-email')).toBeVisible();
    await expect(page.getByTestId('input-password')).toBeVisible();
    await expect(page.getByTestId('btn-save')).toBeVisible();
    await expect(page.getByTestId('btn-login-fb')).toBeVisible();
    await expect(page.getByTestId('btn-login-google')).toBeVisible();
    await expect(page.getByTestId('btn-login-phone')).toBeVisible();
    await expect(page.getByTestId('btn-forgot-password')).toBeVisible();
    await expect(page.getByTestId('btn-register')).toBeVisible();
    await expect(page.getByText(/Login dulu biar bisa komen/)).toBeVisible();
  });

  test('AG-LOGIN-02 Invalid email format shows error and keeps Masuk disabled', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    await page.getByTestId('input-email').fill('bukan-email');
    await page.getByTestId('input-password').fill('abc');
    await page.getByTestId('input-email').blur();
    await expect(page.getByText('Harus diisi dengan format email')).toBeVisible();
    await expect(page.getByTestId('btn-save')).toBeDisabled();
  });

  test('AG-LOGIN-03 Empty fields keep Masuk disabled (boundary)', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    await page.getByTestId('input-email').fill('user@example.com');
    await page.getByTestId('input-password').fill('Password123');
    await page.getByTestId('input-email').fill('');
    await expect(page.getByTestId('btn-save')).toBeDisabled();
    await expect(page.getByTestId('input-email')).toHaveValue('');
    await page.getByTestId('input-password').fill('');
    await expect(page.getByTestId('btn-save')).toBeDisabled();
  });

  test('AG-LOGIN-04 Valid-format credentials do not enable submit without Turnstile', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    // Fake data; btn-save and Turnstile are never touched.
    await page.getByTestId('input-email').fill('user@example.com');
    await page.getByTestId('input-password').fill('Password123');
    await expect(page.getByTestId('btn-save')).toBeDisabled();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('AG-LOGIN-05 Password visibility toggle', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'load' });
    const password = page.getByTestId('input-password');
    await password.fill('Secret123');
    await page.getByTestId('eye').click();
    await expect(password).toHaveAttribute('type', 'text');
    await expect(password).toHaveValue('Secret123');
    // the icon's data-qa-id flips from "eye" to "eye-off" while the password is shown
    await page.getByTestId('eye-off').click();
    await expect(password).toHaveAttribute('type', 'password');
  });

  test('AG-LOGIN-06 Secondary links navigate (guest login entry points)', async ({ page }) => {
    for (const id of ['hd-login', 'create-story', 'hd-notification']) {
      await page.goto('/', { waitUntil: 'load' });
      await page.getByTestId(id).first().click();
      await expect(page, `${id} should lead to login`).toHaveURL(/\/login/);
    }

    await page.goto('/login', { waitUntil: 'load' });
    await page.getByTestId('btn-register').click();
    await expect(page).toHaveURL(/\/register/);

    await page.goto('/login', { waitUntil: 'load' });
    await page.getByTestId('btn-forgot-password').click();
    await expect(page).toHaveURL(/forgot-password/);
  });
});
