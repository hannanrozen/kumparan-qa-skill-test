import { BasePage } from './BasePage';

/** Search results at /search/<keyword>. Results arrive a few seconds after "load". */
export class SearchPage extends BasePage {
  /** 'Tidak ditemukan hasil untuk "<keyword>"'. The page still lists recommended stories below it. */
  get emptyState() { return this.qa('not-found-search-title'); }
  get tabs() { return this.qa('tab-bar-item-container'); }
  tab(name: string) { return this.tabs.getByRole('button', { name, exact: true }); }
  get sortRelevance() { return this.qa('menu-relevance'); }
  get sortNewest() { return this.qa('menu-newest'); }
  get results() { return this.main.getByTestId('listicle-media-card-story'); }
  /** Title link inside a result card (the first link of a card is the publisher). */
  resultLink(index = 0) {
    return this.results.nth(index).locator('a[href]:has([data-qa-id="media-card-title"])').first();
  }
  /** WAF page returned for requests that look like an attack. */
  get blockedByWaf() { return this.page.getByText(/IP Anda terdeteksi melakukan traffic yang tidak wajar/); }
}
