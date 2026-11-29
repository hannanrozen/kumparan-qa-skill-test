// Mobile (Pixel 7) logged-in checks for ART-12, AUTH-13 and AUTH-12, using the session in .auth/user.json.
// The only writes are like/unlike (always reverted) and logout, which ends the session, so it runs last.
// Usage: node scripts/probe-mobile-session.mjs [articlePath-to-unlike-first]
import { chromium, devices } from '@playwright/test';

const BASE = 'https://m.kumparan.com';
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['Pixel 7'], storageState: '.auth/user.json' });
const page = await context.newPage();
const results = {};

const likeBtn = () => page.locator('[data-qa-id="btn-like"]').first();
const isLiked = async () => /like-active/.test((await likeBtn().locator('img').first().getAttribute('src')) ?? '');
const count = async () => Number((await likeBtn().innerText()).replace(/\D/g, '') || 0);
const settle = async (target) => {
  // Clicks right after load can be ignored until hydration; re-read the state before every retry.
  for (let i = 0; i < 10; i++) {
    if ((await isLiked()) === target) return true;
    await likeBtn().click();
    await page.waitForFunction(
      ([t]) => /like-active/.test(document.querySelector('[data-qa-id="btn-like"] img')?.getAttribute('src') ?? '') === t,
      [target], { timeout: 3000 }).catch(() => {});
  }
  return (await isLiked()) === target;
};
const mutations = [];
page.on('request', (r) => {
  const op = (r.postData() ?? '').match(/"operationName"\s*:\s*"(CreateLike|Unlike)"/)?.[1];
  if (op) mutations.push(op);
});

const leftover = process.argv[2];
if (leftover) {
  await page.goto(BASE + leftover, { waitUntil: 'load' });
  results.cleanup = { path: leftover, wasLiked: await isLiked(), nowUnliked: await settle(false) };
}

{ // ART-12: rapid clicks leave a consistent state and change the count by at most one.
  await page.goto(BASE + '/', { waitUntil: 'load' });
  const path = new URL(await page.locator('[data-qa-id="headline-card"] a').first().getAttribute('href'), BASE).pathname;
  await page.goto(BASE + path, { waitUntil: 'load' });
  await settle(false);
  await page.reload({ waitUntil: 'load' });
  await settle(false);
  const before = await count();
  mutations.length = 0;
  for (let i = 0; i < 4; i++) await likeBtn().click({ delay: 0 });
  await page.waitForLoadState('networkidle').catch(() => {});
  const uiAfterClicks = await isLiked();
  await page.reload({ waitUntil: 'load' });
  await page.waitForLoadState('networkidle').catch(() => {});
  const serverLiked = await isLiked();
  const after = await count();
  const sent = [...mutations];
  const reverted = await settle(false);
  await page.reload({ waitUntil: 'load' });
  results['ART-12'] = {
    path, clicks: 4, mutationsSent: sent, uiAfterClicks, serverLikedAfterReload: serverLiked,
    countBefore: before, countAfterReload: after, consistent: uiAfterClicks === serverLiked && Math.abs(after - before) <= 1,
    reverted, finalLiked: await isLiked(),
  };
}

{ // AUTH-12: logout from the mobile sidebar returns the user to guest state.
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.locator('[data-qa-id="burger-menu"]').click();
  const logout = page.getByText(/^(Keluar|Logout)$/).first();
  await logout.scrollIntoViewIfNeeded();
  await logout.click();
  await page.waitForLoadState('load');
  await page.goto(BASE + '/', { waitUntil: 'load' });
  await page.locator('[data-qa-id="burger-menu"]').click();
  const guest = await page.locator('[data-qa-id="anchor-login-wrapper"]').getByText(/Masuk/).first()
    .isVisible({ timeout: 8000 }).catch(() => false);
  await page.screenshot({ path: 'docs/evidence/AUTH-12-mobile-logged-out.png' });
  results['AUTH-12'] = { guestAfterLogout: guest };
}

{ // AUTH-13: Back after logout must not restore the session; like sends the user to login.
  await page.goBack({ waitUntil: 'load' }).catch(() => {});
  await page.goBack({ waitUntil: 'load' }).catch(() => {});
  const path = results['ART-12'].path;
  await page.goto(BASE + path, { waitUntil: 'load' });
  let redirected = false;
  for (let i = 0; i < 5 && !redirected; i++) {
    await likeBtn().click();
    redirected = await page.waitForURL(/\/login/, { timeout: 3000 }).then(() => true, () => false);
  }
  results['AUTH-13'] = { likeRedirectsToLogin: redirected, url: page.url() };
}

console.log(JSON.stringify(results, null, 2));
await browser.close();
