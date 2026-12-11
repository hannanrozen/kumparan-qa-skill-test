// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import type { Page } from '@playwright/test';
import { test, expect } from '../web/fixtures/test';

const slugOf = (p: string) => p.split('/').pop()!;
const publisherOf = (p: string) => p.split('/')[1];

// Since the Dec 2026 redesign the comment list is a modal on the article page;
// the old /<publisher>/response/<slug> route redirects to "<article>?comment=1".
const openComments = async (page: Page) => {
  await page.getByTestId('share-container').locator('button:has([data-qa-id="message-circle"])').click();
  await expect(page.getByTestId('comment-modal')).toBeVisible();
};
const counter = (page: Page) => page.getByText(/^\d+ komentar$/).first();

test.describe('Comment panel (guest)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-CMT-01 Comment button opens comment panel', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await openComments(page);
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
    await expect(counter(page)).toBeVisible();
    await expect(page.getByText('Tulis Komentar', { exact: true })).toBeVisible();
    await expect(page.getByTestId('comment-input-card')).toBeVisible();
    await expect(page.getByTestId('input-comment').locator('textarea')).toBeVisible();
    await expect(page.getByTestId('btn-send-comment')).toBeVisible();
  });

  test('AG-CMT-02 Empty state', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await openComments(page);
    await expect(counter(page)).toBeVisible();
    // Only meaningful when the article has no comments; skip otherwise
    test.skip((await counter(page).innerText()).trim() !== '0 komentar', 'article already has comments');
    await expect(page.getByTestId('comment-modal').getByText('Belum ada komentar', { exact: true })).toBeVisible();
  });

  test('AG-CMT-03 Old response route opens the same panel', async ({ page, articlePath }) => {
    await page.goto(`/${publisherOf(articlePath)}/response/${slugOf(articlePath)}`, { waitUntil: 'load' });
    await expect(page).toHaveURL(new RegExp(`${articlePath}\\?comment=1$`));
    await expect(page.getByTestId('comment-modal')).toBeVisible();
    await expect(counter(page)).toBeVisible();
  });

  test('AG-CMT-04 Guest authorization on comment editor (observation only, never send)', async ({ page, articlePath, blockedMutations }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await openComments(page);
    // Type only; send is never clicked.
    await page.getByTestId('input-comment').locator('textarea').click();
    await page.keyboard.type('tes');
    // OBS-01: guests can type and send stays enabled until the server rejects it.
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.getByTestId('btn-send-comment')).toBeVisible();
    await expect(page.getByTestId('btn-send-comment')).toBeEnabled();
    expect(blockedMutations).toEqual([]);
  });

  test('AG-CMT-05 Closing the panel returns to the article', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await openComments(page);
    await page.getByTestId('btn-close-modal').click();
    await expect(page.getByTestId('comment-modal')).toHaveCount(0);
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
    await expect(page.getByTestId('story-title')).toBeVisible();
  });
});
