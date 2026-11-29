// Reproduces BUG-03 deterministically: delay kumparan JS bundles (simulated slow network),
// type a keyword and press Enter before hydration. Usage: node scripts/repro-bug-03.mjs
import { chromium, devices } from '@playwright/test';

const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
await page.route(/\.js(\?|$)/, async (route) => {
  await new Promise((r) => setTimeout(r, 4000)); // slow script download
  await route.continue();
});
await page.goto('https://kumparan.com/', { waitUntil: 'domcontentloaded' });
const input = page.locator('[data-qa-id="input-search"]');
await input.fill('indonesia');
await input.press('Enter');
await page.waitForLoadState('domcontentloaded');
await page.waitForTimeout(2000);
console.log('URL after Enter:', page.url());
console.log(page.url().includes('/search/indonesia') ? 'NOT reproduced' : 'REPRODUCED: native GET instead of search route');
await page.evaluate((url) => {
  const b = document.createElement('div');
  b.textContent = `BUG-03 · URL after Enter: ${url}  (expected /search/indonesia)`;
  b.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:2147483647;background:#c00;color:#fff;font:600 16px sans-serif;padding:10px';
  document.body.appendChild(b);
}, page.url());
await page.screenshot({ path: 'docs/evidence/BUG-03-search-prehydration.png' });
await browser.close();
