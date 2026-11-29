// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';

test.describe('Search', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-SRCH-01 Search by keyword (happy path)', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    const input = page.getByTestId('input-search').first();
    await input.fill('prabowo');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/search\/prabowo$/);
    await expect(page.getByTestId('page-title')).toBeVisible();
    for (const tab of ['story', 'video-story', 'kumparan_plus', 'topic', 'user', 'publisher']) {
      await expect(page.getByTestId(`tab-${tab}`)).toBeVisible();
    }
    await expect(page.getByTestId('story-result-card').first()).toBeVisible();
    await expect(page.getByTestId('relevant-active')).toBeVisible();
    await expect(page.getByTestId('newest-non-active')).toBeVisible();
  });

  test('AG-SRCH-02 Sort to Terbaru', async ({ page }) => {
    await page.goto('/search/prabowo', { waitUntil: 'load' });
    await page.getByTestId('label-newest-non-active').click();
    await expect(page.getByTestId('newest-active')).toBeVisible();
    await expect(page.getByTestId('story-result-card').first()).toBeVisible();
  });

  test('AG-SRCH-03 No results', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    const input = page.getByTestId('input-search').first();
    await input.fill('zzqxjkwv9876qq');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/search\/zzqxjkwv9876qq$/);
    await expect(page.getByText('Story tidak ditemukan')).toBeVisible();
    await expect(page.getByText('Sudah benarkah story yang dicari?')).toBeVisible();
    await expect(page.getByTestId('story-result-card')).toHaveCount(0);
  });

  test('AG-SRCH-04 Empty query (boundary)', async ({ page }) => {
    await page.goto('/search', { waitUntil: 'load' });
    const input = page.getByTestId('input-search').first();
    await input.click();
    await input.press('Enter');
    await expect(page).toHaveURL(/\/search$/);
    await expect(input).toBeVisible();
    await expect(page.getByTestId('not-found-page')).toHaveCount(0);
  });

  test('AG-SRCH-05 Special characters and long input (negative)', async ({ page }) => {
    let dialogSeen = false;
    page.on('dialog', async (d) => { dialogSeen = true; await d.dismiss(); });
    await page.goto('/', { waitUntil: 'load' });
    let input = page.getByTestId('input-search').first();
    await input.fill('<script>alert(1)</script>');
    await input.press('Enter');
    await expect(page).toHaveURL(/\/search\//);
    await expect(page.getByTestId('tab-story')).toBeVisible();
    await page.goto('/', { waitUntil: 'load' });
    input = page.getByTestId('input-search').first();
    await input.fill('a'.repeat(300));
    await input.press('Enter');
    await expect(page).toHaveURL(/\/search\//);
    await expect(page.getByTestId('tab-story')).toBeVisible();
    await expect(page.getByTestId('not-found-page')).toHaveCount(0);
    expect(dialogSeen).toBe(false);
  });

  test('AG-SRCH-06 Result opens article', async ({ page }) => {
    await page.goto('/search/prabowo', { waitUntil: 'load' });
    // The card container itself does not navigate; click its title link.
    const link = page.getByTestId('story-result-card').first().getByRole('link').first();
    const href = await link.getAttribute('href');
    await link.click();
    await expect(page).toHaveURL(new RegExp(`${href}$`));
    await expect(page.getByTestId('story-title')).toBeVisible();
  });

  test('AG-SRCH-07 Other result tabs', async ({ page }) => {
    await page.goto('/search/prabowo', { waitUntil: 'load' });
    // Tabs route to /topik, /user and /publisher.
    await page.getByTestId('tab-topic').click();
    await expect(page).toHaveURL(/\/search\/prabowo\/topik$/);
    await page.getByTestId('tab-user').click();
    await expect(page).toHaveURL(/\/search\/prabowo\/user$/);
    await page.getByTestId('tab-publisher').click();
    await expect(page).toHaveURL(/\/search\/prabowo\/publisher$/);
    await expect(page.getByTestId('tab-publisher')).toBeVisible();
  });
});
