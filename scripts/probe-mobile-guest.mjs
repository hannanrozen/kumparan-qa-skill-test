// Mobile (Pixel 7) guest probes for AUTH-17, SRC-04, SRC-05 and NAV-05. Nothing is submitted to kumparan:
// the login probe uses fake data and only checks the URL. Usage: node scripts/probe-mobile-guest.mjs
import { chromium, devices } from '@playwright/test';

const browser = await chromium.launch();
const newPage = async (slowJs = false) => {
  const context = await browser.newContext({ ...devices['Pixel 7'] });
  const page = await context.newPage();
  if (slowJs) {
    // Hold JS bundles back so the input is used before React takes over (pre-hydration).
    await page.route(/\.js(\?|$)/, async (route) => {
      await new Promise((r) => setTimeout(r, 4000));
      await route.continue();
    });
  }
  return page;
};
const results = {};

{ // AUTH-17: credentials typed before hydration must not end up in the URL.
  const page = await newPage(true);
  await page.goto('https://m.kumparan.com/login', { waitUntil: 'domcontentloaded' });
  await page.locator('input[type="text"], input[type="email"]').first().fill('pre.hydration@example.com');
  const pwd = page.locator('input[type="password"]').first();
  await pwd.fill('NotARealPass1');
  await pwd.press('Enter');
  await page.waitForLoadState('load');
  const url = new URL(page.url());
  results['AUTH-17'] = { url: page.url(), pass: !url.search.includes('NotARealPass1') && !url.search.includes('pre.hydration') };
  await page.context().close();
}

{ // SRC-04: search submitted before hydration should still open the results page.
  const page = await newPage(true);
  await page.goto('https://m.kumparan.com/search', { waitUntil: 'domcontentloaded' });
  const input = page.locator('[data-qa-id="input-search"]');
  await input.fill('indonesia');
  await input.press('Enter');
  await page.waitForLoadState('load');
  await page.waitForURL(/indonesia/, { timeout: 15000 }).catch(() => {});
  results['SRC-04'] = { url: page.url(), pass: /\/search\/indonesia/.test(page.url()) };
  await page.context().close();
}

{ // SRC-05: a keyword of three spaces should be ignored or trimmed.
  const page = await newPage();
  await page.goto('https://m.kumparan.com/search', { waitUntil: 'load' });
  const input = page.locator('[data-qa-id="input-search"]');
  await input.click();
  await input.pressSequentially('   ');
  await input.press('Enter');
  await page.waitForLoadState('load');
  await page.waitForURL(/%20/, { timeout: 8000 }).catch(() => {});
  results['SRC-05'] = { url: page.url(), pass: !/%20/.test(page.url()) };
  await page.context().close();
}

{ // NAV-05: dark mode toggle in the mobile sidebar switches the page theme and back.
  const page = await newPage();
  await page.goto('https://m.kumparan.com/', { waitUntil: 'load' });
  const bg = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const light = await bg();
  await page.locator('[data-qa-id="burger-menu"]').click();
  const toggle = page.getByText(/mode gelap|dark mode|tema gelap/i).first();
  const found = await toggle.isVisible({ timeout: 8000 }).catch(() => false);
  let dark = null, back = null;
  if (found) {
    await toggle.click();
    await page.waitForFunction((l) => getComputedStyle(document.body).backgroundColor !== l, light, { timeout: 8000 }).catch(() => {});
    dark = await bg();
    await page.screenshot({ path: 'docs/evidence/NAV-05-mobile-dark.png' });
    await toggle.click();
    await page.waitForFunction((l) => getComputedStyle(document.body).backgroundColor === l, light, { timeout: 8000 }).catch(() => {});
    back = await bg();
  }
  results['NAV-05'] = { toggleFound: found, light, dark, back, pass: found && dark !== light && back === light };
  await page.context().close();
}

console.log(JSON.stringify(results, null, 2));
await browser.close();
