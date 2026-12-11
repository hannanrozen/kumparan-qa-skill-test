import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

/** Login page. The inputs lost their own data-qa-id in the December 2026 redesign (both are "uikit-input"). */
export class LoginPage extends BasePage {
  get email() { return this.main.getByPlaceholder('Email', { exact: true }); }
  get password() { return this.main.getByPlaceholder('Password', { exact: true }); }
  /** Eye button next to the password; its icon is "eye-off" while hidden and "eye" while shown. */
  get togglePassword() { return this.main.locator('button:has([data-qa-id^="eye"])').first(); }
  get iconHidden() { return this.qa('eye-off', this.togglePassword); }
  get iconShown() { return this.qa('eye', this.togglePassword); }
  get submit() { return this.qa('btn-save'); }
  get forgotPassword() { return this.qa('btn-forgot-password'); }
  get register() { return this.main.getByText('Daftar Sekarang!', { exact: true }); }
  get loginWithGoogle() { return this.qa('btn-login-google'); }
  get loginWithFacebook() { return this.qa('btn-login-fb'); }
  get loginWithPhone() { return this.qa('btn-login-phone'); }
  get intro() { return this.main.getByText(/Login dulu biar bisa komen/); }
  /** Cloudflare Turnstile token; stays empty in headless runs, so submit stays disabled. */
  get captchaToken() { return this.page.locator('input[name="cf-turnstile-response"]'); }

  async goto() {
    await this.open('/login');
    await expect(this.email).toBeVisible();
  }

  async fill(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    // validation messages appear on blur
    await this.password.blur();
  }

  /** Validation / server message rendered inside the login form. */
  message(text: string) {
    return this.main.getByText(text, { exact: true });
  }
}
