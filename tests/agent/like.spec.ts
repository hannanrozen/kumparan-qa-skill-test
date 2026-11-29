// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import { test, expect } from '../web/fixtures/test';

test.describe('Like (guest)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');
  // The guest like must reach the server to be rejected, so the write guard is off here.
  test.use({ allowMutations: true });

  test('AG-LIKE-01 Guest like redirects to login (authorization)', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    const likeButton = page.getByTestId('btn-like');
    await expect(likeButton).toBeVisible();
    const before = (await likeButton.innerText()).trim();
    await likeButton.click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByTestId('input-email')).toBeVisible();

    // No like recorded: reopening the article shows the same count
    await page.goto(articlePath, { waitUntil: 'load' });
    await expect(page.getByTestId('btn-like')).toHaveText(before);
  });

  test('AG-LIKE-02 Repeat guest like does not change count (negative)', async ({ page, articlePath }) => {
    // Redirects every time in real Chrome (Jam 0116a0be); only the Playwright back-restored page misses it.
    test.fixme(true, 'automation-only: history-restored article does not redirect reliably; manual check passes');
    await page.goto(articlePath, { waitUntil: 'load' });
    const before = (await page.getByTestId('btn-like').innerText()).trim();
    await page.getByTestId('btn-like').click();
    await expect(page).toHaveURL(/\/login/);
    await page.goBack({ waitUntil: 'load' });
    await expect(page.getByTestId('btn-like')).toBeVisible();
    await page.getByTestId('btn-like').click();
    await expect(page).toHaveURL(/\/login/);

    await page.goto(articlePath, { waitUntil: 'load' });
    await expect(page.getByTestId('btn-like')).toHaveText(before);
  });
});
