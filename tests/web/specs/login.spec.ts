import { test, expect, data } from '../fixtures/test';
import { loadAccounts } from '../fixtures/auth';

const { messages } = data;

test.describe('Login page - guest @auth', () => {
  test.beforeEach(async ({ login }) => {
    await login.goto();
  });

  test('AUTH-01 login page shows every sign-in option @smoke', async ({ login }) => {
    await expect(login.email).toBeVisible();
    await expect(login.password).toHaveAttribute('type', 'password');
    await expect(login.submit).toBeVisible();
    await expect(login.forgotPassword).toBeVisible();
    await expect(login.register).toBeVisible();
    await expect(login.loginWithGoogle).toBeVisible();
    await expect(login.loginWithFacebook).toBeVisible();
    await expect(login.loginWithPhone).toBeVisible();
  });

  test('AUTH-02 submit stays disabled while the form is empty', async ({ login }) => {
    await expect(login.email).toHaveValue('');
    await expect(login.password).toHaveValue('');
    await expect(login.submit).toBeDisabled();
  });

  test('AUTH-03 empty email shows the required-field message', async ({ login }) => {
    await login.fill('', 'ValidPass123');
    await expect(login.message(messages.required)).toBeVisible();
    await expect(login.submit).toBeDisabled();
  });

  test('AUTH-04 invalid email format is rejected with a clear message', async ({ login }) => {
    for (const email of ['notanemail', 'user@', '@domain.com', 'user@domain']) {
      await test.step(`email "${email}"`, async () => {
        await login.fill(email, 'ValidPass123');
        await expect(login.message(messages.emailFormat)).toBeVisible();
        await expect(login.submit).toBeDisabled();
      });
    }
  });

  test('AUTH-05 password length boundary: 7 rejected, 8 accepted', async ({ login }) => {
    const { invalid } = loadAccounts();
    await login.fill(invalid.unregisteredEmail, 'a'.repeat(7));
    await expect(login.message(messages.passwordMin)).toBeVisible();

    await login.fill(invalid.unregisteredEmail, 'a'.repeat(8));
    await expect(login.message(messages.passwordMin)).toBeHidden();
    await expect(login.message(messages.emailFormat)).toBeHidden();
  });

  test('AUTH-06 password visibility can be toggled', async ({ login }) => {
    await login.password.fill('SecretPass1');
    await expect(login.password).toHaveAttribute('type', 'password');
    await expect(login.iconHidden).toBeVisible();
    await login.togglePassword.click();
    await expect(login.password).toHaveAttribute('type', 'text');
    await expect(login.password).toHaveValue('SecretPass1');
    await expect(login.iconShown).toBeVisible();
    await login.togglePassword.click();
    await expect(login.password).toHaveAttribute('type', 'password');
    await expect(login.iconHidden).toBeVisible();
  });
});

test.describe('Login page links @auth', () => {
  test('AUTH-15 "Lupa Password" opens the reset page', async ({ login, page }) => {
    await login.goto();
    await login.forgotPassword.click();
    await expect(page).toHaveURL(/\/forgot-password/);
  });

  test('AUTH-16 "Daftar Sekarang" opens the registration page', async ({ login, page }) => {
    await login.goto();
    await login.register.click();
    await expect(page).toHaveURL(/\/register/);
  });
});

test.describe('Login entry point @auth', () => {
  test('AUTH-07 guest reaches the login page from the header', async ({ home, page }) => {
    await home.goto();
    const entry = await home.loginEntryPoint();
    await expect(entry).toBeVisible();
    await entry.click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByPlaceholder('Email', { exact: true })).toBeVisible();
  });
});
