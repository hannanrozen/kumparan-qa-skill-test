import { test, expect, data } from '../fixtures/test';

test.describe('Homepage & navigation @nav', () => {
  test.beforeEach(async ({ home }) => {
    await home.goto();
  });

  test('NAV-01 homepage shows logo, headlines and trending @smoke', async ({ home }) => {
    await expect(home.logo).toBeVisible();
    await expect(home.headlineCards.first()).toBeVisible();
    await expect(home.trending).toBeAttached();
  });

  test('NAV-02 opening a headline loads the article page', async ({ home, page }) => {
    const link = home.firstHeadlineLink();
    const href = await link.getAttribute('href');
    expect(href).toBeTruthy();
    await home.firstHeadlineTitle().click();
    await expect(page).toHaveURL(new RegExp(href!.split('-').pop()!));
    await expect(page.getByTestId('story-title').first()).toBeVisible();
  });

  test('NAV-03 channel navigation opens the News channel', async ({ home, page, isMobile }) => {
    if (isMobile) {
      await home.openMobileMenu();
      await home.mobileMenuItem('news').click();
    } else {
      await home.desktopChannelLink('News').click();
    }
    await expect(page).toHaveURL(/\/(channel\/news|news)\/?$/);
  });

  test('NAV-04 mobile sidebar opens and closes', async ({ home, isMobile }) => {
    test.skip(!isMobile, 'Sidebar exists only on the mobile site');
    // The sidebar slides off-canvas instead of being removed, so assert viewport presence.
    await expect(home.mobileMenuItem('beranda')).not.toBeInViewport();
    await home.openMobileMenu();
    await expect(home.mobileMenuItem('beranda')).toBeInViewport();
    await home.sidebarClose.click();
    await expect(home.mobileMenuItem('beranda')).not.toBeInViewport();
  });
});

test.describe('Search @search', () => {
  test('SRC-01 keyword search lists matching stories', async ({ home, search, page, isMobile }) => {
    await home.goto();
    await home.search(data.searchKeyword);
    await expect(page).toHaveURL(new RegExp(`/search/${data.searchKeyword}`));
    if (!isMobile) await expect(search.resultsHeading).toBeVisible();
    await expect(search.emptyState).toBeHidden();
    await expect(search.results.first()).toBeVisible();
    expect(await search.results.count()).toBeGreaterThan(0);
  });

  test('SRC-02 search with no match shows an empty state', async ({ home, search }) => {
    await home.goto();
    await home.search(data.searchNoResultKeyword);
    await expect(search.emptyState).toBeVisible();
    await expect(search.results).toHaveCount(0);
  });
});

test.describe('Search input safety @search @security', () => {
  test('SRC-03 HTML/script in the keyword is encoded, never executed', async ({ home, search, page }) => {
    const payload = '<img src=x onerror=alert(1)>';
    let dialogOpened = false;
    page.on('dialog', async (d) => { dialogOpened = true; await d.dismiss(); });
    await home.goto();
    await home.search(payload);
    await expect(page).toHaveURL(/\/search\/%3Cimg/);
    await expect(search.results.or(search.emptyState).first()).toBeVisible();
    await expect(page.locator('img[src="x"]')).toHaveCount(0);
    expect(dialogOpened).toBe(false);
  });
});

test.describe('Theme @nav', () => {
  test('NAV-05 dark mode toggle switches the page theme', async ({ home, page, isMobile }) => {
    test.skip(isMobile, 'Mobile exposes dark mode inside the sidebar; covered manually');
    await home.goto();
    const bodyBg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    const light = await bodyBg();
    await home.qa('hd-theme').click();
    await expect.poll(bodyBg).not.toBe(light);
    await home.qa('hd-theme').click();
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
