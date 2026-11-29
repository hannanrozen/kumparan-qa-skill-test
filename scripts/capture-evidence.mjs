// Captures screenshots for BUG-01 / BUG-02 into docs/evidence. Never submits anything.
// Usage: node scripts/capture-evidence.mjs
import { chromium, devices } from '@playwright/test';

const SLUG = 'ingin-perang-ukraina-selesai-trump-minta-putin-stop-agresi-ke-eropa-28eaA8TmQbO';
const browser = await chromium.launch();
const context = await browser.newContext({ ...devices['Desktop Chrome'], viewport: { width: 1280, height: 800 } });
// safety net: abort any write to kumparan
await context.route(/kumparan\.com\/.*(graphql|query)/, (route) =>
  /\bmutation\b/i.test(route.request().postData() ?? '') ? route.abort() : route.fallback(),
);
const page = await context.newPage();
const qa = (id) => page.locator(`[data-qa-id="${id}"]`).first();

// BUG-01
await page.goto(`https://kumparan.com/report/story/${SLUG}`, { waitUntil: 'load' });
await qa('radio-btn-option-report-5').click();
await qa('input-report').fill('     ');
await qa('input-report').evaluate((el) => (el.style.outline = '3px solid red'));
await qa('btn-report').evaluate((el) => (el.style.outline = '3px solid red'));
console.log('BUG-01 submit disabled =', await qa('btn-report').isDisabled());
await qa('main-section').screenshot({ path: 'docs/evidence/BUG-01-whitespace-reason.png' });

// BUG-02
const fresh = await context.newPage();
await fresh.goto(`https://kumparan.com/report/story/${SLUG}`, { waitUntil: 'load' });
await fresh.locator('[data-qa-id="btn-cancel"]').first().click();
await fresh.waitForTimeout(2500);
console.log('BUG-02 URL after Batal =', fresh.url());
await fresh.setContent(`<body style="font:16px sans-serif;padding:24px">
  <h2>BUG-02 evidence</h2><p>Opened <code>/report/story/${SLUG}</code> in a new tab and clicked <b>Batal</b>.</p>
  <p>Resulting URL: <code style="color:#c00">${fresh.url()}</code></p></body>`);
await fresh.screenshot({ path: 'docs/evidence/BUG-02-cancel-blank.png' });

await browser.close();
