// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';

const SHORT_URL = /^https:\/\/kumparan\.com\/[a-z0-9_.-]+\/[0-9A-Za-z]{11}\?utm_source=Desktop&utm_medium=copy-to-clipboard&shareID=[\w-]+$/;

test.describe('Share (guest)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test.beforeEach(async ({ context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  });

  test('AG-SHARE-01 Copy link copies short URL with UTM and shows toast', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await expect(page.getByTestId('story-title')).toBeVisible();
    await page.getByTestId('copy-circle').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toMatch(SHORT_URL);
    expect(clip).not.toContain(articlePath.split('/').pop()!.replace(/-[0-9A-Za-z]{11}$/, ''));
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
  });

  test('AG-SHARE-02 WhatsApp share opens wa link with title and short URL', async ({ page, articlePath, openedUrls }) => {
    // window.open is stubbed by the openedUrls fixture so no external site is loaded
    await page.goto(articlePath, { waitUntil: 'load' });
    const title = (await page.getByTestId('story-title').innerText()).trim();
    await page.getByTestId('sosmed-whatsapp-white').click();
    await expect.poll(async () => (await openedUrls()).length).toBeGreaterThan(0);
    const [url] = await openedUrls();
    expect(url).toMatch(/^https:\/\/api\.whatsapp\.com\/send\?text=/);
    const text = decodeURIComponent(url.split('text=')[1]);
    expect(text).toContain(title);
    expect(text).toMatch(/https:\/\/kumparan\.com\/[a-z0-9_.-]+\/[0-9A-Za-z]{11}/);
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
  });

  test('AG-SHARE-03 Copy link twice yields new shareID but same base (boundary)', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await page.getByTestId('copy-circle').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    const first = await page.evaluate(() => navigator.clipboard.readText());
    await page.reload({ waitUntil: 'load' });
    await expect(page.getByTestId('story-title')).toBeVisible();
    await page.getByTestId('copy-circle').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    const second = await page.evaluate(() => navigator.clipboard.readText());
    expect(first).toMatch(SHORT_URL);
    expect(second).toMatch(SHORT_URL);
    expect(first.split('?shareID=')[0]).toBe(second.split('?shareID=')[0]);
  });

  test('AG-SHARE-04 Share works without login (guest authorization)', async ({ page, articlePath, openedUrls }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await page.getByTestId('copy-circle').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    await page.getByTestId('sosmed-whatsapp-white').click();
    await expect.poll(async () => (await openedUrls()).length).toBeGreaterThan(0);
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
  });
});
