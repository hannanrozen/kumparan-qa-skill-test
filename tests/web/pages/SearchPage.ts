import { BasePage } from './BasePage';

export class SearchPage extends BasePage {
  get emptyState() { return this.page.getByText('Story tidak ditemukan', { exact: true }); }
  get resultsHeading() { return this.page.getByText('Hasil Pencarian', { exact: true }); }
  get results() { return this.page.getByTestId('story-result-card'); }
}
