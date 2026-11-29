import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

/** Comment ("response") page reached from the article comment button. Comments are never submitted. */
export class CommentPage extends BasePage {
  get section() { return this.qa('comment-section'); }
  get inputCard() { return this.qa('input-comment'); }
  /** The visible editor is a <textarea id="comment-editor"> inside the data-qa-id wrapper. */
  get input() { return this.inputCard.locator('textarea'); }
  get label() { return this.page.getByText('Tulis Komentar', { exact: true }); }
  get counterTitle() { return this.qa('title', this.section); }
  get sendButton() { return this.qa('btn-send-comment'); }
  get emptyState() { return this.qa('no-comment'); }
  get commentedStory() { return this.qa('selected-commented-card'); }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/response\//);
    await expect(this.section).toBeVisible();
    await expect(this.input).toBeVisible();
  }
}
