import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

/** "Laporkan Konten" page. The report is never submitted by the tests. */
export class ReportPage extends BasePage {
  option(index: number) { return this.qa(`radio-btn-option-report-${index}`); }
  get options() { return this.page.locator('[data-qa-id^="radio-btn-option-report-"]'); }
  get otherReason() { return this.qa('input-report'); }
  get submit() { return this.main.getByTestId('btn-report'); }
  get cancel() { return this.qa('btn-cancel'); }
  get heading() { return this.page.getByText('Laporkan Konten', { exact: true }); }

  async goto(slug: string) {
    await this.open(`/report/story/${slug}`);
    await expect(this.heading).toBeVisible();
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/report\/story\//);
    await expect(this.heading).toBeVisible();
  }
}
