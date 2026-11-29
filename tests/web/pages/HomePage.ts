import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  get logo() { return this.qa('hd-logo'); }
  get headlineCards() { return this.page.getByTestId('headline-card'); }
  /** Desktop shows a trending block on the page; mobile exposes it as a "Trending" shortcut in the top bar. */
  get trending() { return this.qa(this.isMobile ? 'nb-trending' : 'trending-section'); }

  // desktop header
  get desktopSearchInput() { return this.qa('input-search'); }
  get desktopLoginButton() { return this.qa('hd-login'); }
  get desktopCreateStory() { return this.qa('create-story'); }

  // mobile header + sidebar
  get burgerMenu() { return this.qa('burger-menu'); }
  get mobileSearchIcon() { return this.qa('hd-search'); }
  get sidebarClose() { return this.qa('close-sidebar'); }
  get sidebarLogin() { return this.qa('anchor-login-wrapper'); }

  async goto() {
    await this.open('/');
    await expect(this.logo).toBeVisible();
  }

  /** First article link on the homepage headline carousel. */
  firstHeadlineLink(): Locator {
    return this.headlineCards.first().locator('a[href]').first();
  }

  /** The visible headline text of the first card; image overlays can cover the anchor itself. */
  firstHeadlineTitle(): Locator {
    return this.headlineCards.first().getByTestId('title').first();
  }

  async openMobileMenu() {
    await this.burgerMenu.click();
    await expect(this.sidebarClose).toBeInViewport();
  }

  /** Channel entry inside the mobile sidebar, e.g. "news" -> data-qa-id="label-list-item-news". */
  mobileMenuItem(name: string) {
    return this.qa(`label-list-item-${name.toLowerCase()}`);
  }

  /** Channel link inside the desktop header navigation (no data-qa-id on these links). */
  desktopChannelLink(name: string) {
    return this.qa('header-section').getByRole('link', { name, exact: true });
  }

  /** Opens the search UI and submits a keyword for both layouts. */
  async search(keyword: string) {
    if (this.isMobile) {
      await this.mobileSearchIcon.click();
      await expect(this.page).toHaveURL(/\/search/);
    }
    const input = this.qa('input-search');
    await input.fill(keyword);
    await input.press('Enter');
  }

  /** True when the header shows a guest call-to-action ("Masuk"). */
  async loginEntryPoint(): Promise<Locator> {
    if (this.isMobile) {
      await this.openMobileMenu();
      return this.sidebarLogin;
    }
    return this.desktopLoginButton;
  }
}
