// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
// Mobile suite: Pixel 7, kumparan.com redirects to m.kumparan.com. Runs on agent-mobile only.
import { test, expect } from '../web/fixtures/test';

const SHORT_MOBILE_URL = /^https:\/\/kumparan\.com\/[a-z0-9_.-]+\/[0-9A-Za-z]{11}\?utm_source=Mobile&utm_medium=copy-to-clipboard&shareID=[\w-]+$/;
const MOBILE = 'https://m.kumparan.com';

test.describe('Mobile (agent-mobile, Pixel 7, m.kumparan.com)', () => {
  test.skip(({ isMobile }) => !isMobile, 'mobile suite: runs on agent-mobile only');

  test('AG-MOB-01 Mobile redirect and container', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page).toHaveURL(/^https:\/\/m\.kumparan\.com\//);
    await expect(page.getByTestId('main-content')).toBeVisible();
    await expect(page.getByTestId('main-section')).toHaveCount(0);
    await expect(page.getByTestId('burger-menu')).toBeVisible();
    await expect(page.getByTestId('hd-search')).toBeVisible();
    await expect(page.getByTestId('input-search')).not.toBeVisible();
    await expect(page.getByTestId('hd-login')).not.toBeVisible();
    for (const id of ['nb-top-news', 'nb-video-story', 'nb-audio-story', 'nb-trending']) {
      await expect(page.getByTestId(id), id).toBeVisible();
    }
  });

  test('AG-MOB-02 Burger sidebar open/close', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    // Sidebar items are always "visible" in the DOM, so use toBeInViewport
    await expect(page.getByTestId('anchor-login-wrapper')).not.toBeInViewport();
    await page.getByTestId('burger-menu').click();
    await expect(page.getByTestId('anchor-login-wrapper')).toBeInViewport();
    await expect(page.getByTestId('anchor-login-wrapper')).toContainText('Masuk');
    await expect(page.getByTestId('label-list-item-beranda')).toBeInViewport();
    // the sidebar list scrolls inside the panel, so lower items start below the Pixel 7 viewport
    await page.getByTestId('label-list-item-tekno').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('label-list-item-tekno')).toBeInViewport();
    await expect(page.getByTestId('label-list-item-berlangganan')).toContainText('Berlangganan');
    await page.getByTestId('label-list-item-berlangganan').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('label-list-item-berlangganan')).toBeInViewport();
    await expect(page.getByTestId('sosmed-instagram')).toBeAttached();
    await page.getByTestId('app-version').scrollIntoViewIfNeeded();
    await expect(page.getByTestId('app-version')).toHaveText(/Version \d/);
    await page.getByTestId('close-sidebar').click();
    await expect(page.getByTestId('anchor-login-wrapper')).not.toBeInViewport();
  });

  test('AG-MOB-03 Burger navigation', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.getByTestId('burger-menu').click();
    await page.getByTestId('label-list-item-tekno').click();
    await expect(page).toHaveURL(`${MOBILE}/channel/tekno`);
    await page.getByTestId('burger-menu').click();
    await page.getByTestId('anchor-login-wrapper').click();
    await expect(page).toHaveURL(`${MOBILE}/login`);
    await expect(page.getByTestId('input-email')).toBeVisible();
  });

  test('AG-MOB-04 Mobile search page', async ({ page }) => {
    await page.goto('/', { waitUntil: 'load' });
    await page.getByTestId('hd-search').click();
    await expect(page).toHaveURL(`${MOBILE}/search`);
    await expect(page.getByTestId('input-search')).toBeVisible();
    await expect(page.getByTestId('popular-search-section')).toBeVisible();
    await page.getByTestId('input-search').fill('prabowo');
    await page.getByTestId('input-search').press('Enter');
    await expect(page).toHaveURL(/\/search\/prabowo$/);
    for (const tab of ['story', 'video-story', 'kumparan_plus', 'topic', 'user', 'publisher']) {
      await expect(page.getByTestId(`tab-${tab}`), tab).toBeVisible();
    }
    // results load asynchronously: wait for the first card instead of counting immediately
    await expect(page.getByTestId('story-result-card').first()).toBeVisible();
    await page.getByTestId('input-search').fill('zzqxjkwv9876qq');
    await page.getByTestId('input-search').press('Enter');
    await expect(page).toHaveURL(/\/search\/zzqxjkwv9876qq$/);
    await expect(page.getByText('Story tidak ditemukan')).toBeVisible();
  });

  test('AG-MOB-05 Mobile article share bar', async ({ page, articlePath }) => {
    await page.goto('/', { waitUntil: 'load' });
    await expect(page.getByTestId('carousel-slide').first()).toBeVisible();
    await page.goto(articlePath, { waitUntil: 'load' });
    await expect(page.getByTestId('story-title')).toBeVisible();
    await expect(page.getByTestId('main-content')).toBeVisible();
    await expect(page.getByTestId('share-wrapper')).toBeVisible();
    for (const id of ['sosmed-instagram-circle', 'sosmed-whatsapp-white', 'copy-circle', 'more-vertical']) {
      await expect(page.getByTestId(id).first(), id).toBeVisible();
    }
    await expect(page.getByTestId('btn-like')).toBeVisible();
    await expect(page.getByTestId('btn-comment')).toBeVisible();
    await expect(page.getByTestId('btn-report')).toBeAttached();
  });

  test('AG-MOB-06 Mobile copy link', async ({ page, context, articlePath }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto(articlePath, { waitUntil: 'load' });
    await page.getByTestId('copy-circle').click();
    await expect(page.getByText('URL berhasil disalin')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(SHORT_MOBILE_URL);
  });

  test('AG-MOB-07 Mobile WhatsApp share', async ({ page, articlePath, openedUrls }) => {
    // window.open is stubbed by the openedUrls fixture so no external site is loaded
    await page.goto(articlePath, { waitUntil: 'load' });
    const title = (await page.getByTestId('story-title').innerText()).trim();
    await page.getByTestId('sosmed-whatsapp-white').click();
    await expect.poll(async () => (await openedUrls()).length).toBeGreaterThan(0);
    const [url] = await openedUrls();
    expect(url).toMatch(/^https:\/\/api\.whatsapp\.com\/send\?text=/);
    expect(decodeURIComponent(url.split('text=')[1])).toContain(title);
  });

  test('AG-MOB-08 Mobile Instagram share opens Stories modal', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await page.getByTestId('sosmed-instagram-circle').click();
    await expect(page.getByText('Bagikan ke Stories')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Bagikan', exact: true })).toBeVisible(); // no data-qa-id
    // other share icons are blocked by the modal (trial click must fail the actionability check)
    await expect(page.getByTestId('copy-circle').click({ trial: true, timeout: 2_000 })).rejects.toThrow();
    await page.getByTestId('btn-close-modal').click();
    await expect(page.getByTestId('btn-close-modal')).toHaveCount(0);
  });

  test("AG-MOB-09 Mobile 'more' share sheet", async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await page.getByTestId('more-vertical').last().click();
    const modal = page.getByTestId('modal');
    for (const label of ['Bagikan', 'Stories', 'WhatsApp', 'Facebook', 'X', 'Line', 'Salin', 'Laporkan Tulisan']) {
      await expect(modal.getByText(label, { exact: true }), label).toBeVisible();
    }
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`.replace('https://kumparan.com', '')));
    // 'Laporkan Tulisan' leads to /report/story/<slug>.
    await modal.getByText('Laporkan Tulisan', { exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`/report/story/${articlePath.split('/').pop()}$`));
  });

  test.describe('guest like (write guard off)', () => {
    // The guest like must reach the server, so the write guard is off for this test only.
    test.use({ allowMutations: true });

    test('AG-MOB-10 Mobile guest like redirects to login', async ({ page, articlePath }) => {
      await page.goto(articlePath, { waitUntil: 'load' });
      await page.getByTestId('btn-like').click();
      await expect(page).toHaveURL(`${MOBILE}/login`);
    });
  });

  test('AG-MOB-10 Mobile guest comment and report forms open (never submitted)', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await page.getByTestId('btn-comment').click();
    await expect(page).toHaveURL(/\/response\//);
    await expect(page.getByTestId('input-comment')).toBeVisible();
    // Report form is opened, never submitted.
    await page.goto(articlePath, { waitUntil: 'load' });
    const link = page.getByTestId('story-footer').getByTestId('btn-report');
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await expect(page).toHaveURL(/\/report\/story\//);
    for (let i = 0; i < 6; i++) await expect(page.getByTestId(`radio-btn-option-report-${i}`)).toBeVisible();
    await expect(page.getByTestId('btn-report')).toBeDisabled();
    await page.getByTestId('radio-btn-option-report-5').click();
    await page.getByTestId('input-report').fill('a'.repeat(81));
    await expect(page.getByTestId('input-report')).toHaveValue('a'.repeat(80));
    await expect(page.getByText('80/80')).toBeVisible();
  });
});
