import { expect, type Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class HomePage extends BasePage {
  get logo() { return this.qa('hd-logo'); }

  /** Story cards on the homepage: big "hero" cards on desktop, list cards on mobile. */
  get storyCards() {
    return this.page.locator('[data-qa-id="hero-media-card-story"], [data-qa-id="listicle-media-card-story"]');
  }
  /** Round "snap" story shortcuts at the top of the homepage (Breaking News, channels...). */
  get snapStories() { return this.page.getByTestId('snap-container'); }
  /** Pinned breaking-news / live-update block. */
  get breakingNews() { return this.qa('compratment-breakingnews'); }

  // header (same component on both layouts)
  get burgerMenu() { return this.qa('burger-menu'); }
  get searchButton() { return this.page.locator('button[data-qa-id="search"]').first(); }
  /**
   * The search box only exists after the search button opens the overlay (a portal outside <header>).
   * The <input> has no attributes at all, so it is found next to its magnifier icon.
   */
  get searchInput() { return this.page.locator('div:has(> div > img[data-qa-id="search"]) > input').first(); }
  /** Desktop header shows "Masuk"; mobile hides it in the sidebar. */
  get desktopLoginButton() { return this.header.getByRole('link', { name: 'Masuk', exact: true }); }
  get desktopCreateStory() { return this.header.getByRole('link', { name: 'Buat Tulisan', exact: true }); }
  get desktopThemeToggle() { return this.iconButton('moon', this.header); }

  // sidebar (opened by the burger menu on both layouts)
  get sidebarClose() { return this.qa('close-sidebar'); }
  get sidebarLogin() { return this.page.locator('a[href="/login"]').filter({ hasText: /^Masuk$/ }).last(); }
  get sidebarDarkMode() { return this.qa('label-list-item-dark-mode'); }
  get appVersion() { return this.qa('app-version'); }

  async goto() {
    await this.open('/');
    await expect(this.logo).toBeVisible();
  }

  /** Title link of the first story card (the image link is a sibling and has no text). */
  firstStoryLink(): Locator {
    return this.storyCards.first().locator('a[href]:has([data-qa-id="media-card-title"])').first();
  }

  firstStoryTitle(): Locator {
    return this.storyCards.first().getByTestId('media-card-title').first();
  }

  async openMenu() {
    // right after "load" the burger may not be wired yet and swallows the click: retry until it opens
    await expect(async () => {
      if (!(await this.sidebarClose.isVisible())) await this.burgerMenu.click();
      await expect(this.sidebarClose).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 20_000 });
  }

  async closeMenu() {
    await this.sidebarClose.click();
    // the sidebar is unmounted when closed
    await expect(this.sidebarClose).toBeHidden();
  }

  /** Sidebar entry, e.g. "news" -> data-qa-id="label-list-item-news". */
  menuItem(name: string) {
    return this.qa(`label-list-item-${name.toLowerCase()}`);
  }

  /** Channel link inside the header sub-navigation (no data-qa-id on these links). */
  channelLink(name: string) {
    return this.qa('first-sub-navbar').getByRole('link', { name, exact: true });
  }

  /** Opens the search overlay and submits a keyword (same flow on both layouts). */
  async search(keyword: string) {
    // the search icon can ignore a click made before hydration: retry until the overlay opens
    await expect(async () => {
      if (!(await this.searchInput.isVisible())) await this.searchButton.click();
      await expect(this.searchInput).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 20_000 });
    await this.searchInput.fill(keyword);
    await this.searchInput.press('Enter');
  }

  /** Guest call-to-action: header "Masuk" on desktop, sidebar "Masuk" on mobile. */
  async loginEntryPoint(): Promise<Locator> {
    if (this.isMobile) {
      await this.openMenu();
      return this.sidebarLogin;
    }
    return this.desktopLoginButton;
  }

  /** Toggles dark mode: header moon icon on desktop, sidebar item on mobile. */
  async toggleTheme() {
    if (this.isMobile) {
      await this.openMenu();
      await this.sidebarDarkMode.click();
      if (await this.sidebarClose.isVisible()) await this.closeMenu();
    } else {
      await this.desktopThemeToggle.click();
    }
  }
}
