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

  test('AUTH-10 saved session shows the user as logged in', async ({ home, isMobile }) => {
    await home.goto();
    if (isMobile) {
      // user state loads asynchronously after hydration; reopen the sidebar until it reflects it
      await expect(async () => {
        await home.page.reload({ waitUntil: 'load' });
        await home.openMenu();
        await expect(home.sidebarLogin).toHaveCount(0, { timeout: 5_000 });
      }).toPass({ timeout: 40_000 });
    } else {
      await expect(home.desktopLoginButton).toHaveCount(0, { timeout: 15_000 });
    }
  });

  test.describe('state changes', () => {
    test.use({ allowMutations: true });

    test('ART-10 react then remove the reaction @state', async ({ article, articlePath }) => {
      // The reaction markup for a logged-in account has not been verified since the Dec 2026 redesign
      // (the saved session had expired). Kept disabled so a wrong state check can never leave a real reaction behind.
      test.fixme(true, 'Pending verification of logged-in reaction markup; re-enable after importing a fresh session');
      await article.goto(articlePath);
      const wasReacted = await article.isReacted();
      test.skip(wasReacted, 'Account already reacted to this story; skip rather than change real data');
      try {
        await article.setReacted(true);
      } finally {
        // cleanup: always return the shared production data to its original state
        await article.setReacted(false);
      }
      // persisted: after reload the story has no reaction from this account
      await article.page.reload({ waitUntil: 'load' });
      await expect.poll(() => article.isReacted(), { timeout: 10_000 }).toBe(false);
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
