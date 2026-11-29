// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';
import type { Page } from '@playwright/test';

const CHANNELS: [string, string][] = [
  ['Tekno', 'tekno'], ['News', 'news'], ['Bisnis', 'bisnis'], ['Otomotif', 'otomotif'],
  ['Entertainment', 'entertainment'], ['Woman', 'woman'], ['Bola & Sports', 'bola-sports'],
  ['Food & Travel', 'food-travel'], ['Mom', 'mom'], ['Bolanita', 'bolanita'],
];

async function clickCompartment(page: Page, name: string) {
  const item = page.getByTestId(`category-compartment-${name}`);
  // Items beyond the visible bar live in the "more" popover
  if (!(await item.isVisible())) await page.getByTestId('more-vertical').click();
  await item.click();
}

test.describe('Homepage navigation', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-NAV-01 Homepage loads key sections', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page).toHaveTitle('kumparan.com - Bicara Fakta Lewat Berita');
    for (const id of ['hd-logo', 'input-search', 'hd-login', 'create-story', 'main-menu', 'homepage', 'headline-section', 'trending-section']) {
      await expect(page.getByTestId(id).first(), id).toBeVisible();
    }
    expect(await page.getByTestId('headline-card').count()).toBeGreaterThanOrEqual(5);
    expect(await page.getByTestId('trending-story-item').count()).toBeGreaterThanOrEqual(3);
    await expect(page.getByTestId('app-version')).toHaveText(/Version \d/);
  });

  test('AG-NAV-02 Channel menu navigation', async ({ page }) => {
    for (const [label, slug] of CHANNELS) {
      await page.goto('/', { waitUntil: 'load' });
      await page.getByTestId('main-menu').getByRole('link', { name: label, exact: true }).click();
      await expect(page, label).toHaveURL(new RegExp(`/channel/${slug}$`));
    }
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('AG-NAV-03 Logo returns home', async ({ page }) => {
    // BUG-05: the logo does nothing on /channel/* pages.
    test.fail();
    await page.goto('/channel/tekno', { waitUntil: 'load' });
    // hd-logo exists on both the wrapper <div> and the inner <a href="/">; click the link itself
    await page.getByTestId('hd-logo').last().click();
    await expect(page).toHaveURL('https://kumparan.com/');
  });

  test('AG-NAV-04 Theme toggle switches dark/light', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    const theme = page.getByTestId('hd-theme');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(238, 238, 238)');
    await expect(theme.getByTestId('moon')).toBeVisible();
    await theme.click();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(24, 24, 24)');
    await expect(theme.getByTestId('sun')).toBeVisible();
    await theme.click();
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(238, 238, 238)');
  });

  test('AG-NAV-05 Secondary menu items', async ({ page }) => {
    const items: [string, RegExp][] = [
      ['Video Story', /\/video-story$/],
      ['Kabar Daerah', /\/kabar-daerah$/],
      ['Polling', /\/topic\/polling-kumparan$/],
      ['Zodiak', /\/topic\/zodiak$/],
      ['Breaking News', /\/breakingnews$/],
    ];
    for (const [name, url] of items) {
      await page.goto('/', { waitUntil: 'load' });
      await clickCompartment(page, name);
      await expect(page, name).toHaveURL(url);
    }
  });

  test('AG-NAV-06 Headline card opens article', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    // The card container itself does not navigate; click its title link.
    const link = page.getByTestId('headline-card').first().getByRole('link').first();
    // link text is "<title>\n<publisher>"; the article h1 holds only the title
    const title = (await link.innerText()).split('\n')[0].trim();
    await link.click();
    await expect(page).toHaveURL(/\/[a-z0-9_.-]+\/[a-z0-9-]+-[0-9A-Za-z]{11}$/);
    await expect(page.getByTestId('story-title')).toHaveText(title);
  });

  test('AG-NAV-07 Carousel controls', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    // Scope to the headline section (other homepage sections have their own carousel controls)
    const section = page.getByTestId('headline-section');
    await section.scrollIntoViewIfNeeded(); // cards are taller than the space left in the viewport otherwise
    const first = section.getByTestId('headline-card').first();
    const afterNext = section.getByTestId('headline-card').nth(3);
    await expect(first).toBeInViewport({ ratio: 0.9 });
    await section.getByTestId('carousel-right-control').click();
    await expect(afterNext).toBeInViewport({ ratio: 0.9 });
    await expect(first).not.toBeInViewport({ ratio: 0.9 });
    await section.getByTestId('carousel-left-control').click();
    await expect(first).toBeInViewport({ ratio: 0.9 });
  });

  test('AG-NAV-08 Footer links', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    // These links sit in the header "more" popover, hidden until opened.
    await page.getByTestId('more-vertical').click();
    // Hrefs only; external pages are not opened.
    for (const name of ['Tentang Kami', 'Pedoman Media Siber']) {
      await expect(page.getByRole('link', { name, exact: true }).first()).toHaveAttribute('href', /^https:\/\/showcase\.kumparan\.com\//);
    }
  });
});
