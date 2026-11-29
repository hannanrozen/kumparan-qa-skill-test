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
    await expect(page.getByTestId('story-author').getByTestId('author-name')).toBeVisible();
    await expect(page.getByTestId('publish-date')).toBeVisible();
    await expect(page.getByTestId('reading-time')).toBeVisible();
    await expect(page.getByTestId('article-main')).toBeVisible();
    expect(await page.getByTestId('story-paragraph').count()).toBeGreaterThanOrEqual(1);
    expect(await page.getByTestId('tag-topic').count()).toBeGreaterThanOrEqual(1);
    await expect(page.getByTestId('btn-like')).toBeVisible();
    await expect(page.getByTestId('btn-comment')).toBeVisible();
    await expect(page.getByTestId('share-wrapper')).toBeVisible();
    await expect(page.getByTestId('story-footer').getByTestId('btn-report')).toHaveText('Laporkan tulisan');
    await expect(page.getByTestId('home-breadcrumb')).toHaveText('Beranda');
    await expect(page.getByTestId('channel-name')).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
  });

  test('AG-ART-02 Breadcrumb channel navigation', async ({ page, articlePath }) => {
    const channel = (await page.getByTestId('channel-name').innerText()).trim();
    await page.getByTestId('home-breadcrumb').click();
    await expect(page).toHaveURL('https://kumparan.com/');
    await page.goBack({ waitUntil: 'load' });
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
    await page.getByTestId('channel-name').click();
    await expect(page).toHaveURL(/\/channel\//);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(new RegExp(channel, 'i'));
  });

  test('AG-ART-03 Tag topic link', async ({ page }) => {
    const tag = page.getByTestId('tag-topic').first();
    const label = (await tag.innerText()).trim();
    // Keyboard activation: late-loading content shifts the tag list, so a coordinate click can hit the photo link above it.
    await tag.press('Enter');
    await expect(page).toHaveURL(/\/topic\//);
    await expect(page.getByText(label, { exact: false }).first()).toBeVisible();
  });

  test('AG-ART-04 Counters are non-negative integers (boundary)', async ({ page }) => {
    await expect(page.getByTestId('btn-like')).toHaveText(/^\d+$/);
    await expect(page.getByTestId('btn-comment')).toHaveText(/^\d+$/);
  });
});
