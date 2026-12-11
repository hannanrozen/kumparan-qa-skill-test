// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';

const MISSING = '/kumparannews/halaman-yang-tidak-ada-xyz12300000';

test.describe('404 page', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-404-01 Unknown route shows not-found page', async ({ page }) => {
    const response = await page.goto(MISSING, { waitUntil: 'load' });
    expect(response?.status()).toBe(404);
    await expect(page.getByText('Maaf, halaman tidak ditemukan')).toBeVisible();
    await expect(page.getByText('Tapi tenang, masih banyak konten menarik lainnya')).toBeVisible();
    await expect(page.getByTestId('back-to-home')).toHaveText('Lihat konten lain');
  });

  test('AG-404-02 Back-to-home CTA', async ({ page }) => {
    await page.goto(MISSING, { waitUntil: 'load' });
    await page.getByTestId('back-to-home').click();
    await expect(page).toHaveURL('https://kumparan.com/');
    await expect(page.getByTestId('main-section')).toBeVisible();
  });

  test('AG-404-03 Unknown article / report / response routes', async ({ page }) => {
    // Pins current behaviour: /report/story/<unknown> answers 200 instead of 404 and shows no form (BUG-06).
    const article = await page.goto('/kumparannews/slug-tidak-ada-0000000000', { waitUntil: 'load' });
    expect(article?.status()).toBe(404);
    await expect(page.getByText('Maaf, halaman tidak ditemukan')).toBeVisible();

    // /response/<unknown> answers 404 with the not-found page since the Dec 2026 redesign
    const response = await page.goto('/kumparannews/response/tidak-ada', { waitUntil: 'load' });
    expect(response?.status()).toBe(404);
    await expect(page.getByText('Maaf, halaman tidak ditemukan')).toBeVisible();

    const report = await page.goto('/report/story/tidak-ada', { waitUntil: 'load' });
    expect(report?.status()).toBe(200);
    await expect(page.getByTestId('hd-logo').first()).toBeVisible(); // page shell still renders, no blank crash
    await expect(page.getByTestId('radio-btn-option-report-0')).toHaveCount(0);
  });

  test('AG-404-04 Header stays usable on 404', async ({ page }) => {
    await page.goto(MISSING, { waitUntil: 'load' });
    await page.locator('button[data-qa-id="search"]').click();
    const input = page.locator('div:has(> div > img[data-qa-id="search"]) > input').first();
    await input.fill('prabowo');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/search\/prabowo$/);
    await expect(page.getByTestId('main-section').getByTestId('listicle-media-card-story').first()).toBeVisible({ timeout: 25_000 });
  });
});
