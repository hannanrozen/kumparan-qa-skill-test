// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';

const slugOf = (p: string) => p.split('/').pop()!;
const publisherOf = (p: string) => p.split('/')[1];

test.describe('Comment page (guest)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');

  test('AG-CMT-01 Comment button opens comment page', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    const title = (await page.getByTestId('story-title').innerText()).trim();
    await page.getByTestId('btn-comment').click();
    await expect(page).toHaveURL(new RegExp(`/${publisherOf(articlePath)}/response/${slugOf(articlePath)}$`));
    // comment-section is used by both the outer <section> and a nested container; assert the outer one
    await expect(page.getByTestId('comment-section').first()).toBeVisible();
    await expect(page.getByRole('heading', { level: 2 })).toHaveText(/^\d+ Komentar$/);
    await expect(page.getByTestId('selected-commented-card')).toContainText(title);
    await expect(page.getByTestId('comment-input-card')).toBeVisible();
    await expect(page.getByTestId('input-comment')).toBeVisible();
    await expect(page.getByTestId('btn-send-comment')).toBeVisible();
  });

  test('AG-CMT-02 Empty state', async ({ page, articlePath }) => {
    await page.goto(`/${publisherOf(articlePath)}/response/${slugOf(articlePath)}`, { waitUntil: 'load' });
    const heading = page.getByRole('heading', { level: 2 });
    await expect(heading).toHaveText(/^\d+ Komentar$/);
    // Only meaningful when the article has no comments (observed article had 0); skip otherwise
    test.skip((await heading.innerText()).trim() !== '0 Komentar', 'article already has comments');
    await expect(page.getByTestId('no-comment')).toHaveText('Belum ada komentar');
    await expect(heading).toHaveText('0 Komentar');
  });

  test('AG-CMT-03 Comment count matches article counter', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await expect(page.getByTestId('btn-comment')).toHaveText(/^\d+$/);
    const count = (await page.getByTestId('btn-comment').innerText()).trim();
    await page.getByTestId('btn-comment').click();
    await expect(page.getByRole('heading', { level: 2, name: /^\d+ Komentar$/ })).toHaveText(`${count} Komentar`);
  });

  test('AG-CMT-04 Guest authorization on comment editor (observation only, never send)', async ({ page, articlePath, blockedMutations }) => {
    await page.goto(`/${publisherOf(articlePath)}/response/${slugOf(articlePath)}`, { waitUntil: 'load' });
    // Type only; send is never clicked.
    await page.getByTestId('input-comment').click();
    await page.keyboard.type('tes');
    // OBS-01: guests can type and send stays enabled until the server rejects it.
    await expect(page).toHaveURL(/\/response\//);
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.getByTestId('btn-send-comment')).toBeVisible();
    await expect(page.getByTestId('btn-send-comment')).toBeEnabled();
    expect(blockedMutations).toEqual([]);
  });

  test('AG-CMT-05 Back to article from comment page', async ({ page, articlePath }) => {
    await page.goto(`/${publisherOf(articlePath)}/response/${slugOf(articlePath)}`, { waitUntil: 'load' });
    await page.getByTestId('selected-commented-card').getByRole('link').first().click();
    await expect(page).toHaveURL(new RegExp(`${articlePath}$`));
    await expect(page.getByTestId('story-title')).toBeVisible();
  });
});
