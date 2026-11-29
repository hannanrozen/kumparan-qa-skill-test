import { test, expect } from '../fixtures/test';
import { AUTH_FILE, EXPIRED_SESSION_REASON, NO_SESSION_REASON, hasSavedSession, isSessionAccepted } from '../fixtures/auth';

/**
 * Logged-in scenarios. They reuse the session saved by `npm run auth:save`
 * and are skipped (not failed) when no session exists.
 * Comments and reports are never submitted; likes are always reverted.
 */
test.describe('Logged-in user @auth @session', () => {
  test.skip(!hasSavedSession(), NO_SESSION_REASON);
  test.use({ storageState: hasSavedSession() ? AUTH_FILE : undefined });

  let sessionAccepted = false;
  test.beforeAll(async ({ browser }) => {
    sessionAccepted = await isSessionAccepted(browser);
  });
  test.beforeEach(() => {
    test.skip(!sessionAccepted, EXPIRED_SESSION_REASON);
  });

  test('AUTH-10 saved session shows the user as logged in', async ({ home, page, isMobile }) => {
    await home.goto();
    if (isMobile) {
      // user state loads asynchronously after hydration; reopen the sidebar until it reflects it
      await expect(async () => {
        await home.page.reload({ waitUntil: 'load' });
        await home.openMobileMenu();
        await expect(page.getByTestId('label-text-masuk')).toBeHidden({ timeout: 5_000 });
      }).toPass({ timeout: 40_000 });
    } else {
      await expect(home.desktopLoginButton).toHaveCount(0);
    }
  });

  test.describe('state changes', () => {
    test.use({ allowMutations: true });

  test('ART-10 like then unlike updates the counter @state', async ({ article, articlePath }) => {
    await article.goto(articlePath);
    const wasLiked = await article.isLiked();
    test.skip(wasLiked, 'Account already likes this story; skip rather than change real data');
    // The count rendered right after load can briefly show a cached value, so compare the two
    // settled states (liked vs unliked) instead of trusting the first number on the page.
    let likedCount = 0;
    try {
      await article.setLiked(true);
      likedCount = await article.likeCount();
      expect(likedCount).toBeGreaterThanOrEqual(1);
    } finally {
      // cleanup: always return the shared production data to its original state
      await article.setLiked(false);
    }
    await expect.poll(() => article.likeCount()).toBe(likedCount - 1);
    // persisted: after reload the story is still not liked by this account
    await article.page.reload({ waitUntil: 'load' });
    await expect.poll(() => article.isLiked(), { timeout: 10_000 }).toBe(false);
  });
  });

  test('CMT-10 logged-in user can type a comment and send becomes available', async ({ article, comment, articlePath }) => {
    await article.goto(articlePath);
    await article.commentButton.click();
    await comment.expectLoaded();
    await comment.input.fill('Komentar uji otomatis - tidak dikirim');
    await expect(comment.input).toHaveValue('Komentar uji otomatis - tidak dikirim');
    await expect(comment.sendButton).toBeEnabled();
    // intentionally NOT clicking send (test rule: do not submit comments);
    // the auto mutation guard would abort it anyway.
  });

  test('RPT-10 logged-in user can complete the report form up to submit', async ({ report, articlePath }) => {
    await report.goto(articlePath.split('/').pop()!);
    await report.option(2).click();
    await expect(report.submit).toBeEnabled();
    // "Laporkan" is never clicked
  });
});
