// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import type { Page } from '@playwright/test';
import { test, expect } from '../web/fixtures/test';

// Dec 2026 redesign: header = burger + search icon + "Masuk"/"Buat Tulisan"; two nav rows
// ("navbar" sections, "first-sub-navbar" channels); homepage = snap stories, breaking news, story cards.
const CHANNELS: [string, string][] = [
  ['News', 'news'], ['Bisnis', 'bisnis'], ['Tekno', 'tekno'], ['Entertainment', 'entertainment'],
  ['Mom', 'mom'], ['Otomotif', 'otomotif'], ['Bola & Sports', 'bola-sports'], ['Woman', 'woman'], ['Bolanita', 'bolanita'],
];

/** The burger can swallow a click right after "load" (not hydrated yet): retry until the sidebar is open. */
const openSidebar = async (page: Page) => {
  await expect(async () => {
    if (!(await page.getByTestId('close-sidebar').isVisible())) await page.getByTestId('burger-menu').click();
    await expect(page.getByTestId('close-sidebar')).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: 20_000 });
};

test.describe('Homepage navigation', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-NAV-01 Homepage loads key sections', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page).toHaveTitle(/kumparan/i);
    for (const id of ['hd-logo', 'burger-menu', 'navbar', 'first-sub-navbar', 'main-section', 'compratment-breakingnews']) {
      await expect(page.getByTestId(id).first(), id).toBeVisible();
    }
    for (const name of ['Masuk', 'Buat Tulisan']) {
      await expect(page.locator('header').getByRole('link', { name, exact: true }), name).toBeVisible();
    }
    await expect(page.locator('button[data-qa-id="search"]')).toBeVisible();
    expect(await page.getByTestId('snap-container').count()).toBeGreaterThanOrEqual(5);
    expect(await page.getByTestId('hero-media-card-story').count()).toBeGreaterThanOrEqual(1);
    // the app version moved into the sidebar
    await openSidebar(page);
    await expect(page.getByTestId('app-version')).not.toBeEmpty();
  });

  test('AG-NAV-02 Channel menu navigation', async ({ page }) => {
    test.setTimeout(180_000); // nine homepage round trips
    for (const [label, slug] of CHANNELS) {
      await page.goto('/', { waitUntil: 'load' });
      await page.getByTestId('first-sub-navbar').getByRole('link', { name: label, exact: true }).press('Enter');
      await expect(page, label).toHaveURL(new RegExp(`/channel/${slug}$`));
    }
  });

  test('AG-NAV-03 Logo returns home', async ({ page }) => {
    // BUG-05 (logo did nothing on /channel/*) no longer reproduces after the Dec 2026 redesign.
    await page.goto('/channel/tekno', { waitUntil: 'load' });
    // hd-logo exists on both the <a href="/"> and the <img> inside it; click the link itself
    await page.locator('a[data-qa-id="hd-logo"]').press('Enter');
    await expect(page).toHaveURL('https://kumparan.com/');
  });

  test('AG-NAV-04 Theme toggle switches dark/light', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    const theme = page.locator('header button:has([data-qa-id="moon"])');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    // the toggle can ignore a click made before hydration; retry until the theme flips
    await expect(async () => {
      await theme.click();
      await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(20, 20, 20)', { timeout: 3_000 });
    }).toPass({ timeout: 20_000 });
    await theme.click();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
  });

  test('AG-NAV-05 Section menu items', async ({ page }) => {
    const items: [string, RegExp][] = [
      ['Breaking News', /\/breakingnews$/],
      ['Feed', /\/feed$/],
      ['Video Story', /\/video-story$/],
      ['Audio Story', /\/audio-story$/],
      ['kumparanPLUS', /\/kumparan-plus$/],
      ['Opini & Cerita', /\/opini-cerita$/],
    ];
    for (const [name, url] of items) {
      await page.goto('/', { waitUntil: 'load' });
      await page.getByTestId('navbar').getByRole('link', { name, exact: true }).press('Enter');
      await expect(page, name).toHaveURL(url);
    }
  });

  test('AG-NAV-06 Story card opens article', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    // The image link and the title link are siblings; use the one holding the title.
    const card = page.getByTestId('hero-media-card-story').first();
    const link = card.locator('a[href]:has([data-qa-id="media-card-title"])');
    const title = (await card.getByTestId('media-card-title').innerText()).trim();
    // keyboard activation: lazy-loaded blocks shift the layout under a coordinate click
    await link.press('Enter');
    await expect(page).toHaveURL(/\/[a-z0-9_.-]+\/[a-z0-9-]+-[0-9A-Za-z]{11}$/);
    await expect(page.getByTestId('story-title')).toHaveText(title);
  });

  test('AG-NAV-07 Snap story carousel scrolls', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    const first = page.getByTestId('snap-container').first();
    const xBefore = (await first.boundingBox())!.x;
    await page.locator('button:has([data-qa-id="arrow-right"])').first().click();
    await expect.poll(async () => (await first.boundingBox())?.x ?? xBefore).toBeLessThan(xBefore);
  });

  test('AG-NAV-08 Footer links', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    // Company / policy links live at the bottom of the sidebar since the redesign. Hrefs only.
    await openSidebar(page);
    for (const id of ['label-list-item-pedoman-media', 'label-list-item-panduan-komunitas', 'label-list-item-karir']) {
      await expect(page.locator(`[data-qa-id^="${id}"]`), id).toHaveAttribute('href', /^https:\/\/showcase\.kumparan\.com\//);
    }
  });
});
