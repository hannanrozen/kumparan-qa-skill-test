// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';

const MISSING = '/halaman-yang-tidak-ada-xyz123';

test.describe('404 page', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-404-01 Unknown route shows not-found page', async ({ page }) => {
    const response = await page.goto(MISSING, { waitUntil: 'load' });
    expect(response?.status()).toBe(404);
    await expect(page.getByTestId('not-found-page')).toBeVisible();
    await expect(page.getByText('Maaf, halaman tidak ditemukan')).toBeVisible();
    await expect(page.getByText('Tapi tenang, masih banyak konten menarik lainnya')).toBeVisible();
    await expect(page.getByTestId('back-to-home')).toHaveText('Lihat konten lain');
  });

  test('AG-404-02 Back-to-home CTA', async ({ page }) => {
    await page.goto(MISSING, { waitUntil: 'load' });
    await page.getByTestId('back-to-home').click();
    await expect(page).toHaveURL('https://kumparan.com/');
    await expect(page.getByTestId('headline-section')).toBeVisible();
  });

  test('AG-404-03 Unknown article / report / response routes', async ({ page }) => {
    // Pins current behaviour: /report/story/<unknown> stays blank with status 200 (BUG-06).
    const article = await page.goto('/kumparannews/slug-tidak-ada-0000000000', { waitUntil: 'load' });
    expect(article?.status()).toBe(404);
    await expect(page.getByTestId('not-found-page')).toBeVisible();

    for (const path of ['/report/story/tidak-ada', '/kumparannews/response/tidak-ada']) {
      const res = await page.goto(path, { waitUntil: 'load' });
      expect(res?.status(), path).toBe(200);
      await expect(page.getByTestId('hd-logo').first(), path).toBeVisible(); // page shell still renders, no blank crash
      await expect(page.getByTestId('radio-btn-option-report-0'), path).toHaveCount(0);
      // /response/<unknown> shows the not-found page; /report/story/<unknown> does not.
      await expect(page.getByTestId('not-found-page'), path).toHaveCount(path.includes('/response/') ? 1 : 0);
    }
  });

  test('AG-404-04 Header stays usable on 404', async ({ page }) => {
    await page.goto(MISSING, { waitUntil: 'load' });
    const input = page.getByTestId('input-search').first();
    await input.fill('prabowo');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/search\/prabowo$/);
    await expect(page.getByTestId('story-result-card').first()).toBeVisible();
  });
});
