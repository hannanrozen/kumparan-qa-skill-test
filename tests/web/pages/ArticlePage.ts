import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Story page. Since the December 2026 redesign the like counter, breadcrumb and share row are gone:
 * a floating action bar ("share-container") holds reaction, comment, WhatsApp, copy link and more.
 */
export class ArticlePage extends BasePage {
  get title() { return this.qa('story-title'); }
  get authorSection() { return this.qa('story-author-section'); }
  /** Publisher name, e.g. "kumparanNEWS"; links to the publisher page. */
  get publisher() { return this.qa('avatar-header-title', this.authorSection); }
  /** "11 Desember 2026 7:35 WIB · waktu baca 1 menit" */
  get meta() { return this.qa('avatar-header-description', this.authorSection); }
  get paragraphs() { return this.page.getByTestId('story-paragraph'); }
  get endOfArticle() { return this.qa('end_of_article'); }
  /** Topic chips under the story: data-qa-id="topic-0", "topic-1", ... */
  get topics() { return this.page.locator('[data-qa-id^="topic-"]:not([data-qa-id^="topic-card"]):not([data-qa-id="topic-section"])'); }

  // floating action bar
  get actionBar() { return this.qa('share-container'); }
  get reactionButton() { return this.iconButton('add-emoji', this.actionBar); }
  get reactionPopup() { return this.qa('reaction-popup-container'); }
  get commentButton() { return this.iconButton('message-circle', this.actionBar); }
  get shareWhatsApp() { return this.iconButton('whatsapp', this.actionBar); }
  get copyLink() { return this.iconButton('copy', this.actionBar); }
  get shareMore() { return this.iconButton('send', this.actionBar); }

  get alertMessage() { return this.qa('alert-container'); }
  get footer() { return this.qa('story-footer-view'); }
  get reportLink() { return this.footer.getByRole('link', { name: 'Laporkan tulisan' }); }

  async goto(path: string) {
    const res = await this.open(path);
    await expect(this.title).toBeVisible();
    return res;
  }

  /** Short story id at the end of the slug, e.g. ".../judul-berita-28eaA8TmQbO" -> "28eaA8TmQbO". */
  static storyId(path: string) {
    return path.split('-').pop()!;
  }

  /** Opens the reaction picker and picks one emoji (first = ❤️ "LIKE"). */
  async react(index = 0) {
    await this.openReactions();
    await this.reactionPopup.getByRole('button').nth(index).click();
  }

  /** Right after "load" the button may not be wired yet and ignores the click, so retry until the picker opens. */
  async openReactions() {
    await expect(async () => {
      if (!(await this.reactionPopup.isVisible())) await this.reactionButton.click();
      await expect(this.reactionPopup).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 20_000 });
  }

  /** Report link sits low in the footer; scroll it into view before clicking. */
  async openReport() {
    await this.reportLink.scrollIntoViewIfNeeded();
    // The floating action bar or a sticky ad can overlap the footer link, so follow the href when blocked.
    const href = await this.reportLink.getAttribute('href');
    await this.reportLink.click({ timeout: 5_000 }).catch(() => this.page.goto(href!));
  }

  /**
   * Logged-in reaction state. When the account has reacted, the bar shows the chosen emoji
   * instead of the "add-emoji" icon.
   */
  async isReacted(): Promise<boolean> {
    return (await this.actionBar.getByTestId('add-emoji').count()) === 0;
  }

  /** Idempotent: react with ❤️ or remove the reaction by picking the same emoji again. */
  async setReacted(target: boolean) {
    await expect(async () => {
      if ((await this.isReacted()) !== target) {
        await this.actionBar.locator('button').first().click();
        await expect(this.reactionPopup).toBeVisible({ timeout: 3_000 });
        await this.reactionPopup.getByRole('button').first().click();
      }
      await expect.poll(() => this.isReacted(), { timeout: 3_000 }).toBe(target);
    }).toPass({ timeout: 25_000 });
  }
}
