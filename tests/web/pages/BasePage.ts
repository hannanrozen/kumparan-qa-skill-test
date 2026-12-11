import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Shared helpers for every page object.
 * Locator priority: data-qa-id (via getByTestId, see testIdAttribute in config)
 * -> role/label/text -> scoped structural selector as a last resort.
 *
 * Since the December 2026 redesign, desktop (kumparan.com) and mobile (m.kumparan.com) share
 * the same component library, so most locators are identical on both layouts.
 */
export abstract class BasePage {
  constructor(readonly page: Page, readonly isMobile: boolean) {}

  /** First element with the given data-qa-id. Several components reuse ids, so scope when needed. */
  qa(id: string, scope: Page | Locator = this.page): Locator {
    return scope.getByTestId(id).first();
  }

  /**
   * Many icon buttons only carry the data-qa-id on the <img> inside them
   * (e.g. <button><img data-qa-id="copy"></button>). This returns the clickable button.
   */
  iconButton(icon: string, scope: Page | Locator = this.page): Locator {
    return scope.locator(`button:has([data-qa-id="${icon}"])`).first();
  }

  /** Main content container ("main-section" on both layouts). */
  get main(): Locator {
    return this.qa('main-section');
  }

  get header(): Locator {
    return this.page.locator('header').first();
  }

  async open(path: string) {
    // Wait for "load" (third-party ads are blocked, so it fires quickly): clicking before the
    // client bundle hydrates makes React miss events and lets forms submit natively.
    // (page.goto retries transient 5xx answers, see the page fixture)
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
