// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';

test.describe('Article page (guest)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test.beforeEach(async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await expect(page.getByTestId('story-title')).toBeVisible();
  });

  test('AG-ART-01 Article page renders core elements', async ({ page, articlePath }) => {
    await expect(page).toHaveTitle(/ \| kumparan\.com$/);
    await expect(page.getByTestId('story-title')).not.toBeEmpty();
    const author = page.getByTestId('story-author-section');
    await expect(author.getByTestId('avatar-header-title')).toBeVisible();
    await expect(author.getByTestId('avatar-header-description')).toHaveText(/\d{1,2} \w+ \d{4}.*waktu baca \d+ menit/);
    expect(await page.getByTestId('story-paragraph').count()).toBeGreaterThanOrEqual(1);
    expect(await page.locator('[data-qa-id^="topic-"] a[href^="/topic/"]').count()).toBeGreaterThanOrEqual(1);
    const bar = page.getByTestId('share-container');
    await expect(bar).toBeVisible();
    for (const icon of ['add-emoji', 'message-circle', 'whatsapp', 'copy', 'send']) {
      await expect(bar.getByTestId(icon), icon).toBeVisible();
    }
    await expect(page.getByTestId('story-footer-view').getByRole('link', { name: 'Laporkan tulisan' })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
  });

  test('AG-ART-02 Logo and publisher navigation', async ({ page, articlePath }) => {
    // The breadcrumb was removed in the Dec 2026 redesign: the logo goes home, the publisher name to its page.
    await page.locator('a[data-qa-id="hd-logo"]').press('Enter');
    await expect(page).toHaveURL('https://kumparan.com/');
    await page.goBack({ waitUntil: 'load' });
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
    const publisher = page.getByTestId('story-author-section').locator('a[href]').first();
    const href = await publisher.getAttribute('href');
    expect(href).toBe(`/${articlePath.split('/')[1]}`);
    await publisher.press('Enter');
    await expect(page).toHaveURL(new RegExp(`${href}$`));
  });

  test('AG-ART-03 Tag topic link', async ({ page }) => {
    const tag = page.locator('[data-qa-id="topic-0"] a');
    const label = (await tag.innerText()).trim();
    // Keyboard activation: late-loading content shifts the tag list, so a coordinate click can hit another link.
    await tag.press('Enter');
    await expect(page).toHaveURL(/\/topic\//);
    await expect(page.getByText(label, { exact: false }).first()).toBeVisible();
  });

  test('AG-ART-04 Comment counter is a non-negative integer (boundary)', async ({ page }) => {
    // The article no longer shows like/comment counters; the comment panel header carries the count.
    await page.getByTestId('share-container').locator('button:has([data-qa-id="message-circle"])').click();
    await expect(page.getByText(/^\d+ komentar$/).first()).toBeVisible();
  });
});
