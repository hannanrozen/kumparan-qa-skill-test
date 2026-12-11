// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
// The form submit is never clicked; the fixture also aborts non-GET requests.
import { test, expect } from '../web/fixtures/test';
import type { Page } from '@playwright/test';

const slugOf = (p: string) => p.split('/').pop()!;
const reportUrl = (p: string) => `/report/story/${slugOf(p)}`;
const OPTIONS = [
  'Spam, Komersial, atau Iklan',
  'Memiliki unsur pornografi',
  'Membahayakan atau menjurus tindakan berbahaya',
  'Mengandung konten kekerasan',
  'Menyinggung SARA',
  'Lainnya',
];

// Dec 2026 redesign: the "Lainnya" textarea lost its data-qa-id; the footer link is a plain anchor.
const reason = (page: Page) => page.getByPlaceholder('Tulis alasan anda...');
const reportLink = (page: Page) => page.getByTestId('story-footer-view').getByRole('link', { name: 'Laporkan tulisan' });

async function openForm(page: Page, articlePath: string) {
  await page.goto(reportUrl(articlePath), { waitUntil: 'load' });
  await expect(page.getByTestId('radio-btn-option-report-0')).toBeVisible();
}

test.describe('Report article form (no submit)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-RPT-01 Report link opens form in initial state', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    const title = (await page.getByTestId('story-title').innerText()).trim();
    const link = reportLink(page);
    await link.scrollIntoViewIfNeeded();
    await link.press('Enter'); // the floating action bar can cover the footer link
    await expect(page).toHaveURL(new RegExp(`${reportUrl(articlePath)}$`));
    await expect(page.getByTestId('main-section').getByTestId('listicle-media-card-story')).toContainText(title);
    for (const [i, text] of OPTIONS.entries()) {
      await expect(page.getByTestId(`radio-btn-option-report-${i}`)).toContainText(text);
    }
    await expect(page.getByTestId('btn-report')).toHaveText('Laporkan');
    await expect(page.getByTestId('btn-report')).toBeDisabled();
    await expect(page.getByTestId('btn-cancel')).toBeEnabled();
    await expect(reason(page)).toHaveCount(0);
  });

  test('AG-RPT-02 Selecting a predefined reason enables Laporkan', async ({ page, articlePath }) => {
    await openForm(page, articlePath);
    await page.getByTestId('radio-btn-option-report-0').click();
    await expect(page.getByTestId('btn-report')).toBeEnabled();
    await expect(reason(page)).toHaveCount(0);
    for (const i of [1, 2, 3, 4]) {
      await page.getByTestId(`radio-btn-option-report-${i}`).click();
      await expect(page.getByTestId('btn-report')).toBeEnabled();
    }
    // Submit is never clicked.
    await expect(page).toHaveURL(new RegExp(`${reportUrl(articlePath)}$`));
  });

  test('AG-RPT-03 Lainnya shows required reason textarea', async ({ page, articlePath }) => {
    await openForm(page, articlePath);
    await page.getByTestId('radio-btn-option-report-5').click();
    await expect(reason(page)).toBeVisible();
    await expect(page.getByText('0/80')).toBeVisible();
    await expect(page.getByTestId('btn-report')).toBeDisabled();
  });

  test('AG-RPT-04 Lainnya reason 80-char limit (boundary)', async ({ page, articlePath }) => {
    await openForm(page, articlePath);
    await page.getByTestId('radio-btn-option-report-5').click();
    const input = reason(page);
    await input.fill('a'.repeat(79));
    await expect(input).toHaveValue('a'.repeat(79));
    await expect(page.getByTestId('btn-report')).toBeEnabled();
    await input.fill('a'.repeat(80));
    await expect(input).toHaveValue('a'.repeat(80));
    await expect(page.getByText('80/80')).toBeVisible();
    await expect(page.getByTestId('btn-report')).toBeEnabled();
    await input.fill('a'.repeat(81));
    await expect(input).toHaveValue('a'.repeat(80));
    await expect(page.getByText('80/80')).toBeVisible();
    await input.fill('');
    await expect(page.getByTestId('btn-report')).toBeDisabled();
    await expect(page.getByText('0/80')).toBeVisible();
  });

  test('AG-RPT-05 Lainnya whitespace-only reason (negative, explore)', async ({ page, articlePath }) => {
    await openForm(page, articlePath);
    await page.getByTestId('radio-btn-option-report-5').click();
    await reason(page).fill('     ');
    await expect(page.getByText('5/80')).toBeVisible();
    // BUG-01: whitespace enables Laporkan. Flip to toBeDisabled() once fixed.
    await expect(page.getByTestId('btn-report')).toBeEnabled();
  });

  test('AG-RPT-06 Cancel returns without reporting', async ({ page, articlePath }) => {
    // Arrive via the article so history has a page to return to
    await page.goto(articlePath, { waitUntil: 'load' });
    const link = reportLink(page);
    await link.scrollIntoViewIfNeeded();
    await link.press('Enter'); // the floating action bar can cover the footer link
    await expect(page).toHaveURL(new RegExp(`${reportUrl(articlePath)}$`));
    await page.getByTestId('radio-btn-option-report-0').click();
    await page.getByTestId('btn-cancel').click();
    await expect(page).not.toHaveURL(/\/report\/story\//);
    // Scrolling the article pushes /full or /<n> into history, so allow that suffix.
    await expect(page).toHaveURL(new RegExp(`${articlePath}(/full|/\\d+)?$`));
    await expect(page.getByTestId('story-title')).toBeVisible();
    await expect(page.getByText(/berhasil dilaporkan|terima kasih/i)).toHaveCount(0);
  });

  test('AG-RPT-07 Report form reachable as guest (authorization)', async ({ page, articlePath }) => {
    // Guests reach the form without a login prompt.
    await page.goto(reportUrl(articlePath), { waitUntil: 'load' });
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.getByTestId('main-section').getByTestId('listicle-media-card-story')).toBeVisible();
    await expect(page.getByTestId('radio-btn-option-report-0')).toBeVisible();
  });

  test('AG-RPT-08 Switching Lainnya back to predefined clears textarea requirement', async ({ page, articlePath }) => {
    await openForm(page, articlePath);
    await page.getByTestId('radio-btn-option-report-5').click();
    await reason(page).fill('alasan lain');
    await page.getByTestId('radio-btn-option-report-0').click();
    await expect(reason(page)).toHaveCount(0);
    await expect(page.getByTestId('btn-report')).toBeEnabled();
  });
});
