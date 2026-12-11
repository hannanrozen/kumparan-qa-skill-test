// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
// Mobile suite: Pixel 7, kumparan.com redirects to m.kumparan.com. Runs on agent-mobile only.
// Since the Dec 2026 redesign the mobile site uses the same components as desktop
// (main-section, share-container action bar, search overlay, comment modal).
import type { Page } from '@playwright/test';
import { test, expect } from '../web/fixtures/test';

const MOBILE = 'https://m.kumparan.com';
const RESULTS = 25_000;
const barButton = (page: Page, icon: string) =>
  page.getByTestId('share-container').locator(`button:has([data-qa-id="${icon}"])`);
const searchInput = (page: Page) => page.locator('div:has(> div > img[data-qa-id="search"]) > input').first();

/** The burger can swallow a click right after "load" (not hydrated yet): retry until the sidebar is open. */
const openSidebar = async (page: Page) => {
  await expect(async () => {
    if (!(await page.getByTestId('close-sidebar').isVisible())) await page.getByTestId('burger-menu').click();
    await expect(page.getByTestId('close-sidebar')).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
};

test.describe('Mobile (agent-mobile, Pixel 7, m.kumparan.com)', () => {
  test.skip(({ isMobile }) => !isMobile, 'mobile suite: runs on agent-mobile only');

  test('AG-MOB-01 Mobile redirect and container', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page).toHaveURL(/^https:\/\/m\.kumparan\.com\//);
    await expect(page.getByTestId('main-section')).toBeVisible();
    await expect(page.getByTestId('burger-menu')).toBeVisible();
    await expect(page.locator('button[data-qa-id="search"]')).toBeVisible();
    // guest login lives in the sidebar on mobile; the header shows notifications instead
    await expect(page.locator('header').getByRole('link', { name: 'Masuk', exact: true })).toHaveCount(0);
    await expect(page.locator('header a[href="/notifications"]')).toBeVisible();
    await expect(page.getByTestId('snap-container').first()).toBeVisible();
    await expect(page.getByTestId('navbar')).toBeVisible();
  });

  test('AG-MOB-02 Burger sidebar open/close', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    // the sidebar is mounted only while open
    await expect(page.getByTestId('label-list-item-home')).toHaveCount(0);
    await openSidebar(page);
    const login = page.locator('a[href="/login"]').filter({ hasText: /^Masuk$/ });
    await expect(login).toBeInViewport();
    await expect(page.locator('a[href="/register"]').filter({ hasText: 'Register' })).toBeVisible();
    await expect(page.getByTestId('label-list-item-home')).toBeInViewport();
    // the list scrolls inside the panel, so lower items start below the Pixel 7 viewport
    await page.getByTestId('label-list-item-tekno').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('label-list-item-tekno')).toBeInViewport();
    await page.getByTestId('label-list-item-dark-mode').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('label-list-item-dark-mode')).toBeInViewport();
    await page.getByTestId('app-version').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('app-version')).not.toBeEmpty();
    await page.getByTestId('close-sidebar').click();
    await expect(page.getByTestId('label-list-item-home')).toHaveCount(0);
  });

  test('AG-MOB-03 Burger navigation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await openSidebar(page);
    await page.getByTestId('label-list-item-tekno').press('Enter');
    await expect(page).toHaveURL(`${MOBILE}/channel/tekno`);
    await openSidebar(page);
    // the sidebar slides in and the link is not stable for a moment: check it, then follow it
    const login = page.locator('a[href="/login"]').filter({ hasText: /^Masuk$/ });
    await expect(login).toBeVisible();
    await page.goto(await login.getAttribute('href') as string, { waitUntil: 'load' });
    await expect(page).toHaveURL(`${MOBILE}/login`);
    await expect(page.getByPlaceholder('Email', { exact: true })).toBeVisible();
  });

  test('AG-MOB-04 Mobile search', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.locator('button[data-qa-id="search"]').click();
    await expect(searchInput(page)).toBeVisible();
    await searchInput(page).fill('prabowo');
    await searchInput(page).press('Enter');
    await expect(page).toHaveURL(/\/search\/prabowo$/);
    for (const name of ['Artikel', 'Topik', 'Video', 'Audio', 'kumparanPLUS']) {
      await expect(page.getByTestId('tab-bar-item-container').getByRole('button', { name, exact: true }), name).toBeVisible();
    }
    // results load asynchronously: wait for the first card instead of counting immediately
    await expect(page.getByTestId('main-section').getByTestId('listicle-media-card-story').first()).toBeVisible({ timeout: RESULTS });
    await page.goto('/search/zzqxjkwv9876qq', { waitUntil: 'load' });
    await expect(page.getByTestId('not-found-search-title')).toContainText('Tidak ditemukan hasil untuk', { timeout: RESULTS });
  });

  test('AG-MOB-05 Mobile article action bar', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await expect(page).toHaveURL(new RegExp(`^${MOBILE}${articlePath}$`));
    await expect(page.getByTestId('story-title')).toBeVisible();
    await expect(page.getByTestId('main-section')).toBeVisible();
    await expect(page.getByTestId('share-container')).toBeVisible();
    for (const icon of ['add-emoji', 'message-circle', 'whatsapp', 'copy', 'send']) {
      await expect(barButton(page, icon), icon).toBeVisible();
    }
    await expect(page.getByTestId('story-footer-view').getByRole('link', { name: 'Laporkan tulisan' })).toBeAttached();
  });

  test('AG-MOB-06 Mobile copy link', async ({ page, context, articlePath }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(articlePath, { waitUntil: 'load' });
    await barButton(page, 'copy').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    // the copied link is the canonical desktop URL, even on m.kumparan.com
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(`https://kumparan.com${articlePath}`);
  });

  test('AG-MOB-07 Mobile WhatsApp share', async ({ page, articlePath, openedUrls }) => {
    // window.open is stubbed by the openedUrls fixture so no external site is loaded
    await page.goto(articlePath, { waitUntil: 'load' });
    const title = (await page.getByTestId('story-title').innerText()).trim();
    await barButton(page, 'whatsapp').click();
    await expect.poll(async () => (await openedUrls()).length).toBeGreaterThan(0);
    const [url] = await openedUrls();
    expect(url).toMatch(/^https:\/\/api\.whatsapp\.com\/send\?text=/);
    const text = decodeURIComponent(url.split('text=')[1]);
    expect(text).toContain(title);
    expect(text).toContain('utm_source=Mobile&utm_medium=wa');
  });

  test('AG-MOB-08 Mobile reaction picker', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await barButton(page, 'add-emoji').click();
    await expect(page.getByTestId('reaction-popup-container').getByRole('button')).toHaveCount(6);
  });

  test('AG-MOB-09 Mobile comment panel', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await barButton(page, 'message-circle').click();
    await expect(page.getByTestId('comment-modal')).toBeVisible();
    await expect(page.getByText(/^\d+ komentar$/).first()).toBeVisible();
    // mobile shows a bottom sheet (drag handle, no visible close button)
    await expect(page.getByTestId('input-comment').locator('textarea')).toBeVisible();
  });

  test.describe('guest reaction (write guard off)', () => {
    // The guest reaction must reach the server, so the write guard is off for this test only.
    test.use({ allowMutations: true });

    test('AG-MOB-10 Mobile guest reaction redirects to login', async ({ page, articlePath }) => {
      await page.goto(articlePath, { waitUntil: 'load' });
      await barButton(page, 'add-emoji').click();
      await page.getByTestId('reaction-popup-container').getByRole('button').first().click();
      await expect(page).toHaveURL(`${MOBILE}/login`);
    });
  });

  test('AG-MOB-11 Mobile guest comment and report forms open (never submitted)', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await barButton(page, 'message-circle').click();
    await expect(page.getByTestId('input-comment').locator('textarea')).toBeVisible();
    // Report form is opened, never submitted.
    await page.goto(articlePath, { waitUntil: 'load' });
    const link = page.getByTestId('story-footer-view').getByRole('link', { name: 'Laporkan tulisan' });
    const href = await link.getAttribute('href');
    await page.goto(href!, { waitUntil: 'load' }); // the floating action bar can cover the footer link
    await expect(page).toHaveURL(/\/report\/story\//);
    for (let i = 0; i < 6; i++) await expect(page.getByTestId(`radio-btn-option-report-${i}`)).toBeVisible();
    await expect(page.getByTestId('btn-report')).toBeDisabled();
    await page.getByTestId('radio-btn-option-report-5').click();
    const reason = page.getByPlaceholder('Tulis alasan anda...');
    await reason.fill('a'.repeat(81));
    await expect(reason).toHaveValue('a'.repeat(80));
    await expect(page.getByText('80/80')).toBeVisible();
  });
});
