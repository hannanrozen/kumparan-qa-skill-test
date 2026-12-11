import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Comment panel. Since the December 2026 redesign comments open in a modal on the article page
 * (the old /<publisher>/response/<slug> route now redirects to "<article>?comment=1").
 * Comments are never submitted by the tests.
 */
export class CommentPage extends BasePage {
  get dialog() { return this.qa('confirmation-dialog'); }
  get section() { return this.qa('comment-modal'); }
  get inputCard() { return this.qa('comment-input-card'); }
  /** The visible editor is a <textarea id="comment-editor"> inside the data-qa-id wrapper. */
  get input() { return this.qa('input-comment').locator('textarea'); }
  get label() { return this.page.getByText('Tulis Komentar', { exact: true }); }
  /** "0 komentar", "12 komentar" in the modal / bottom-sheet header. */
  get counterTitle() { return this.page.getByText(/^\d+ komentar$/i).first(); }
  get sendButton() { return this.qa('btn-send-comment'); }
  get emptyState() { return this.section.getByText('Belum ada komentar', { exact: true }); }
  get closeButton() { return this.qa('btn-close-modal'); }

  async expectLoaded() {
    await expect(this.section).toBeVisible();
    await expect(this.input).toBeVisible();
  }
}
