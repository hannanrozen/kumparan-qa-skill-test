import { test, expect, data } from '../fixtures/test';

/** Search results arrive a few seconds after "load" (separate GraphQL round trips). */
const RESULTS_TIMEOUT = 25_000;

test.describe('Homepage & navigation @nav', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
  });

  test('NAV-01 homepage shows logo, story cards and breaking news @smoke', async ({ home }) => {
    await expect(home.logo).toBeVisible();
    await expect(home.snapStories.first()).toBeVisible();
    await expect(home.storyCards.first()).toBeVisible();
    await expect(home.breakingNews).toBeAttached();
  });

  test('NAV-02 opening a story card loads the article page', async ({ home, page }) => {
    const link = home.firstStoryLink();
    const href = await link.getAttribute('href');
    expect(href).toBeTruthy();
    // keyboard activation: lazy-loaded blocks shift the layout, so a coordinate click can land on another card
    await link.press('Enter');
    await expect(page).toHaveURL(new RegExp(href!.split('-').pop()!));
    await expect(page.getByTestId('story-title').first()).toBeVisible();
  });

  test('NAV-03 channel navigation opens the News channel', async ({ home, page, isMobile }) => {
    if (isMobile) {
      await home.openMenu();
      await home.menuItem('news').click();
    } else {
      await home.channelLink('News').click();
    }
    await expect(page).toHaveURL(/\/channel\/news\/?$/);
  });

  test('NAV-04 sidebar menu opens and closes', async ({ home }) => {
    await expect(home.menuItem('home')).toBeHidden();
    await home.openMenu();
    await expect(home.menuItem('home')).toBeInViewport();
    await home.closeMenu();
    await expect(home.menuItem('home')).toBeHidden();
  });
});

test.describe('Search @search', () => {
  test('SRC-01 keyword search lists matching stories', async ({ home, search, page }) => {
    await home.goto();
    await home.search(data.searchKeyword);
    await expect(page).toHaveURL(new RegExp(`/search/${data.searchKeyword}$`));
    await expect(search.tabs).toBeVisible();
    await expect(search.results.first()).toBeVisible({ timeout: RESULTS_TIMEOUT });
    await expect(search.emptyState).toBeHidden();
    expect(await search.results.count()).toBeGreaterThan(0);
  });

  test('SRC-02 search with no match shows an empty state', async ({ home, search }) => {
    await home.goto();
    await home.search(data.searchNoResultKeyword);
    await expect(search.emptyState).toBeVisible({ timeout: RESULTS_TIMEOUT });
    await expect(search.emptyState).toContainText(`${data.messages.searchEmpty} "${data.searchNoResultKeyword}`);
    // the stories listed below the message are recommendations, not matches
  });
});

test.describe('Search input safety @search @security', () => {
  test('SRC-03 HTML/script in the keyword is never executed', async ({ home, search, page }) => {
    const payload = '<img src=x onerror=alert(1)>';
    let dialogOpened = false;
    page.on('dialog', async (d) => { dialogOpened = true; await d.dismiss(); });
    await home.goto();
    await home.search(payload);
    await expect(page).toHaveURL(/\/search\/%3Cimg/);
    // Since December 2026 kumparan's WAF answers this keyword with a 403 block page;
    // a results / empty-state page is equally acceptable. Either way nothing may execute.
    await expect(search.blockedByWaf.or(search.emptyState).or(search.results.first())).toBeVisible({ timeout: RESULTS_TIMEOUT });
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    expect(dialogOpened).toBe(false);
  });
});

test.describe('Theme @nav', () => {
  test('NAV-05 dark mode toggle switches the page theme', async ({ home, page }) => {
    await home.goto();
    const bodyBg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const light = await bodyBg();
    // the toggle can ignore a click made before hydration: retry until the theme flips
    await expect(async () => {
      await home.toggleTheme();
      await expect.poll(bodyBg, { timeout: 3_000 }).not.toBe(light);
    }).toPass({ timeout: 25_000 });
    await home.toggleTheme();
    await expect.poll(bodyBg).toBe(light);
  });
});

test.describe('Error handling @error', () => {
  test('ERR-01 unknown article returns 404 with a friendly page', async ({ home, page }) => {
    const res = await home.open(data.notFoundPath);
    expect(res?.status()).toBe(404);
    await expect(page.getByText(data.messages.notFound)).toBeVisible();
    await expect(page.getByText('Lihat konten lain')).toBeVisible();
  });
});
