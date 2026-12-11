// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import type { Page } from '@playwright/test';
import { test, expect } from '../web/fixtures/test';

// Dec 2026 redesign: the search box lives in a header overlay (opened by the search icon, no data-qa-id
// on the input); results are list cards that load a few seconds after "load".
const RESULTS = 25_000;
const openSearch = async (page: Page) => {
  const input = page.locator('div:has(> div > img[data-qa-id="search"]) > input').first();
  // the search icon can ignore a click made before hydration: retry until the overlay opens
  await expect(async () => {
    if (!(await input.isVisible())) await page.locator('button[data-qa-id="search"]').click();
    await expect(input).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
  return input;
};
const submitSearch = async (page: Page, keyword: string) => {
  const input = await openSearch(page);
  await input.fill(keyword);
  await input.press('Enter');
};
const results = (page: Page) => page.getByTestId('main-section').getByTestId('listicle-media-card-story');
const tab = (page: Page, name: string) => page.getByTestId('tab-bar-item-container').getByRole('button', { name, exact: true });
/** Active sort pill renders its label in white. */
const isActive = (page: Page, id: string) =>
  page.getByTestId(`label-${id}`).evaluate((e) => getComputedStyle(e).color === 'rgb(255, 255, 255)');

test.describe('Search', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-SRCH-01 Search by keyword (happy path)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await submitSearch(page, 'prabowo');
    await expect(page).toHaveURL(/\/search\/prabowo$/);
    for (const name of ['Artikel', 'Topik', 'Video', 'Audio', 'kumparanPLUS', 'Pengguna']) {
      await expect(tab(page, name), name).toBeVisible();
    }
    await expect(results(page).first()).toBeVisible({ timeout: RESULTS });
    await expect(page.getByTestId('menu-relevance')).toBeVisible();
    await expect(page.getByTestId('menu-newest')).toBeVisible();
    expect(await isActive(page, 'menu-relevance')).toBe(true);
    expect(await isActive(page, 'menu-newest')).toBe(false);
  });

  test('AG-SRCH-02 Sort to Terbaru', async ({ page }) => {
    await page.goto('/search/prabowo', { waitUntil: 'load' });
    await page.getByTestId('menu-newest').click();
    await expect.poll(() => isActive(page, 'menu-newest')).toBe(true);
    await expect(results(page).first()).toBeVisible({ timeout: RESULTS });
  });

  test('AG-SRCH-03 No results', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await submitSearch(page, 'zzqxjkwv9876qq');
    await expect(page).toHaveURL(/\/search\/zzqxjkwv9876qq$/);
    // the message is followed by recommended stories, so cards are not counted here
    await expect(page.getByTestId('not-found-search-title')).toContainText('Tidak ditemukan hasil untuk "zzqxjkwv9876qq', { timeout: RESULTS });
  });

  test('AG-SRCH-04 Empty query (boundary)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    const input = await openSearch(page);
    await expect(async () => {
      await input.press('Enter', { timeout: 3_000 });
      await expect(page).toHaveURL(/\/search$/, { timeout: 3_000 });
    }).toPass({ timeout: 20_000 });
    // OBS-06: an empty keyword navigates to bare /search, which is a 404 page since the redesign
    await expect(page).toHaveURL(/\/search$/);
    await expect(page.getByText('Maaf, halaman tidak ditemukan')).toBeVisible();
  });

  test('AG-SRCH-05 Special characters and long input (negative)', async ({ page }) => {
    let dialogSeen = false;
    page.on('dialog', async (d) => { dialogSeen = true; await d.dismiss(); });
    await page.goto('/', { waitUntil: 'load' });
    await submitSearch(page, '<script>alert(1)</script>');
    await expect(page).toHaveURL(/\/search\//);
    // kumparan's WAF answers script-like keywords with a 403 block page; nothing may execute either way
    await page.waitForLoadState('load');
    await expect(page.locator('script:text("alert(1)")')).toHaveCount(0);
    await page.goto('/', { waitUntil: 'load' });
    await submitSearch(page, 'a'.repeat(300));
    await expect(page).toHaveURL(/\/search\/a{300}$/);
    await page.waitForLoadState('load');
    expect(dialogSeen).toBe(false);
  });

  test('AG-SRCH-06 Result opens article', async ({ page }) => {
    await page.goto('/search/prabowo', { waitUntil: 'load' });
    // The first link of a card is the publisher; the title link holds media-card-title.
    const link = results(page).first().locator('a[href]:has([data-qa-id="media-card-title"])');
    await expect(link).toBeVisible({ timeout: RESULTS });
    const href = await link.getAttribute('href');
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.getByTestId('story-title')).toBeVisible();
  });

  test('AG-SRCH-07 Other result tabs', async ({ page }) => {
    await page.goto('/search/prabowo', { waitUntil: 'load' });
    // tabs ignore clicks until the results page has hydrated: retry the first one
    await expect(async () => {
      await tab(page, 'Topik').click();
      await expect(page).toHaveURL(/\/search\/prabowo\/topic$/, { timeout: 3_000 });
    }).toPass({ timeout: 25_000 });
    await tab(page, 'Pengguna').click();
    await expect(page).toHaveURL(/\/search\/prabowo\/user$/);
    await tab(page, 'Artikel').click();
    await expect(page).toHaveURL(/\/search\/prabowo(\/story)?$/);
  });
});
