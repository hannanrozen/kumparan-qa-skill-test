import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Shared helpers for every page object.
 * Locator priority: data-qa-id (via getByTestId, see testIdAttribute in config)
 * -> role/label/text -> scoped structural selector as a last resort.
 */
export abstract class BasePage {
  constructor(readonly page: Page, readonly isMobile: boolean) {}

  /** First element with the given data-qa-id. Several components reuse ids, so scope when needed. */
  qa(id: string, scope: Page | Locator = this.page): Locator {
    return scope.getByTestId(id).first();
  }

  /** Main content container: "main-section" on desktop, "main-content" on the mobile site. */
  get main(): Locator {
    return this.qa(this.isMobile ? 'main-content' : 'main-section');
  }

  async open(path: string) {
    // Wait for "load" (third-party ads are blocked, so it fires in ~1s): clicking before the
    // client bundle hydrates makes React miss events and lets forms submit natively.
    const response = await this.page.goto(path, { waitUntil: 'load' });
    await this.dismissOverlays();
    return response;
  }

  /** Closes interstitial ads that can cover the page on first load. Safe no-op when absent. */
  async dismissOverlays() {
    const closeAd = this.page.getByTestId('otp-ads-close-modal-btn');
    if (await closeAd.first().isVisible().catch(() => false)) {
      await closeAd.first().click().catch(() => {});
    }
  }

  async expectPath(re: RegExp) {
    await expect(this.page).toHaveURL(re);
  }
}
