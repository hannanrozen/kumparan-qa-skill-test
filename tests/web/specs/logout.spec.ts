import { test, expect } from '../fixtures/test';
import { AUTH_FILE, EXPIRED_SESSION_REASON, NO_SESSION_REASON, hasSavedSession, isSessionAccepted } from '../fixtures/auth';

/**
 * Destructive: may invalidate the saved session on the server.
 * Runs only through `npm run test:logout`; run `npm run auth:save` again afterwards if needed.
 */
test.describe('Logout @auth @destructive', () => {
  test.skip(!hasSavedSession(), NO_SESSION_REASON);
  test.use({ storageState: hasSavedSession() ? AUTH_FILE : undefined });

  let sessionAccepted = false;
  test.beforeAll(async ({ browser }) => {
    sessionAccepted = await isSessionAccepted(browser);
  });
  test.beforeEach(() => {
    test.skip(!sessionAccepted, EXPIRED_SESSION_REASON);
  });

  test('AUTH-12 logout returns the user to guest state', async ({ home, page }) => {
    await home.goto();
    await expect(home.desktopLoginButton).toHaveCount(0);
    await home.qa('header-top').getByRole('img').last().click();
    await page.getByText(/^(Keluar|Logout)$/).click();
    await expect(home.desktopLoginButton).toBeVisible();
  });
});
