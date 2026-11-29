import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  get email() { return this.qa('input-email'); }
  get password() { return this.qa('input-password'); }
  /** Wrapper of the eye icon; the icon itself switches data-qa-id between "eye" and "eye-off". */
  get togglePassword() { return this.qa('right-add-on'); }
  get iconShow() { return this.qa('eye', this.togglePassword); }
  get iconHide() { return this.qa('eye-off', this.togglePassword); }
  get submit() { return this.qa('btn-save'); }
  get forgotPassword() { return this.qa('btn-forgot-password'); }
  get register() { return this.qa('btn-register'); }
  get loginWithGoogle() { return this.qa('btn-login-google'); }
  get loginWithFacebook() { return this.qa('btn-login-fb'); }
  get loginWithPhone() { return this.qa('btn-login-phone'); }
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
