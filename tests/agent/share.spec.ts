// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import type { Page } from '@playwright/test';
import { test, expect } from '../web/fixtures/test';

// Since the Dec 2026 redesign "copy link" copies the plain canonical article URL (no utm/shareID);
// the WhatsApp share text still carries utm + shareID.
const barButton = (page: Page, icon: string) =>
  page.getByTestId('share-container').locator(`button:has([data-qa-id="${icon}"])`);

test.describe('Share (guest)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('AG-SHARE-01 Copy link copies the article URL and shows toast', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await expect(page.getByTestId('story-title')).toBeVisible();
    await barButton(page, 'copy').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toBe(`https://kumparan.com${articlePath}`);
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
  });

  test('AG-SHARE-02 WhatsApp share opens wa link with title and article URL', async ({ page, articlePath, openedUrls }) => {
    // window.open is stubbed by the openedUrls fixture so no external site is loaded
    await page.goto(articlePath, { waitUntil: 'load' });
    const title = (await page.getByTestId('story-title').innerText()).trim();
    await barButton(page, 'whatsapp').click();
    await expect.poll(async () => (await openedUrls()).length).toBeGreaterThan(0);
    const [url] = await openedUrls();
    expect(url).toMatch(/^https:\/\/api\.whatsapp\.com\/send\?text=/);
    const text = decodeURIComponent(url.split('text=')[1]);
    expect(text).toContain(title);
    expect(text).toContain(`https://kumparan.com${articlePath}?utm_source=Desktop&utm_medium=wa&shareID=`);
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
  });

  test('AG-SHARE-03 Copy link is stable across reloads (boundary)', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await barButton(page, 'copy').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    const first = await page.evaluate(() => navigator.clipboard.readText());
    await page.reload({ waitUntil: 'load' });
    await expect(page.getByTestId('story-title')).toBeVisible();
    await barButton(page, 'copy').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    const second = await page.evaluate(() => navigator.clipboard.readText());
    expect(second).toBe(first);
  });

  test('AG-SHARE-04 Share works without login (guest authorization)', async ({ page, articlePath, openedUrls }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await barButton(page, 'copy').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    await barButton(page, 'whatsapp').click();
    await expect.poll(async () => (await openedUrls()).length).toBeGreaterThan(0);
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
  });
});
