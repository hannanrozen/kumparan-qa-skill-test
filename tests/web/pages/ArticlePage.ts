import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

export class ArticlePage extends BasePage {
  get title() { return this.qa('story-title'); }
  get channel() { return this.qa('channel-name'); }
  get breadcrumb() { return this.qa('home-breadcrumb'); }
  get author() { return this.qa('story-author'); }
  get publishDate() { return this.qa('publish-date'); }
  get readingTime() { return this.qa('reading-time'); }
  get paragraphs() { return this.page.getByTestId('story-paragraph'); }
  get endOfArticle() { return this.qa('end_of_article'); }
  get likeButton() { return this.qa('btn-like'); }
  get commentButton() { return this.qa('btn-comment'); }
  get shareWrapper() { return this.qa('share-wrapper'); }
  get shareWhatsApp() { return this.qa('sosmed-whatsapp-white', this.shareWrapper); }
  get copyLink() { return this.qa('copy-circle', this.shareWrapper); }
  get alertMessage() { return this.qa('alert-msg'); }
  get reportLink() { return this.qa('story-footer').getByTestId('btn-report'); }
  get tags() { return this.page.getByTestId('tag-topic'); }

  async goto(path: string) {
    const res = await this.open(path);
    await expect(this.title).toBeVisible();
    return res;
  }

  /** Short story id at the end of the slug, e.g. ".../judul-berita-28eaA8TmQbO" -> "28eaA8TmQbO". */
  static storyId(path: string) {
    return path.split('-').pop()!;
  }

  async likeCount(): Promise<number> {
    const text = (await this.likeButton.innerText()).replace(/\D/g, '');
    return Number(text || 0);
  }

  /** The like icon switches to ".../like-active-<hash>.svg" when the current user has liked the story. */
  async isLiked(): Promise<boolean> {
    const src = (await this.likeButton.locator('img').first().getAttribute('src')) ?? '';
    return /like-active/.test(src);
  }

  /**
   * Idempotent like/unlike. Right after "load" the button may not be wired to the user's state yet and
   * ignores the click, so: click only when the state differs from the target, then wait for it to settle.
   * A late-registering click is never doubled because each retry re-reads the state first.
   */
  async setLiked(target: boolean) {
    await expect(async () => {
      if ((await this.isLiked()) !== target) await this.likeButton.click();
      await expect.poll(() => this.isLiked(), { timeout: 3_000 }).toBe(target);
    }).toPass({ timeout: 25_000 });
  }

  /** Report link sits low in the footer; scroll it into view before clicking. */
  async openReport() {
    await this.reportLink.scrollIntoViewIfNeeded();
    // A sticky ad container can overlap the footer link, so follow the href directly when blocked.
    const href = await this.reportLink.getAttribute('href');
    await this.reportLink.click({ timeout: 5_000 }).catch(() => this.page.goto(href!));
  }
}
