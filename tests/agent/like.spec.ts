// spec: specs/kumparan-reader.plan.md
// seed: tests/agent/seed.spec.ts
import type { Page } from '@playwright/test';
import { test, expect } from '../web/fixtures/test';

// The Dec 2026 redesign replaced the like button + counter with an emoji reaction picker
// (first emoji ❤️ = reactionType LIKE). File name kept so the plan/test mapping stays stable.
const react = async (page: Page) => {
  await page.getByTestId('share-container').locator('button:has([data-qa-id="add-emoji"])').click();
  await expect(page.getByTestId('reaction-popup-container')).toBeVisible();
  await page.getByTestId('reaction-popup-container').getByRole('button').first().click();
};

test.describe('Reaction (guest)', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop suite: runs on agent-desktop only');
  // The guest reaction must reach the server to be rejected, so the write guard is off here.
  test.use({ allowMutations: true });

  test('AG-LIKE-01 Guest reaction redirects to login (authorization)', async ({ page, articlePath, writeAttempts }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await react(page);
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByPlaceholder('Email', { exact: true })).toBeVisible();
    expect(writeAttempts).toContainEqual({ operation: 'createReaction', errorCode: 'Unauthenticated' });
  });

  test('AG-LIKE-02 Reaction picker offers six emoji', async ({ page, articlePath }) => {
    await page.goto(articlePath, { waitUntil: 'load' });
    await page.getByTestId('share-container').locator('button:has([data-qa-id="add-emoji"])').click();
    const popup = page.getByTestId('reaction-popup-container');
    await expect(popup.getByRole('button')).toHaveCount(6);
    for (const emoji of ['❤️', '💡', '🤔', '😮', '😢', '😡']) await expect(popup.getByText(emoji), emoji).toBeVisible();
  });
});
