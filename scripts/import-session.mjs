// Converts a session exported from your own (non-automated) browser into Playwright storageState.
// Why: Cloudflare Turnstile on kumparan's login rejects automated browsers even when a human ticks it,
// so the tester logs in normally in their everyday Chrome and the resulting session is reused.
//
// Input : .auth/curl.txt         - DevTools > Network > request to graphql-v4.kumparan.com > Copy > Copy as cURL (bash)
//         or .auth/cookies.json - Cookie-Editor extension export (JSON)
//         .auth/localStorage.json - optional, DevTools console on kumparan.com: copy(JSON.stringify(localStorage))
// Output: .auth/user.json, then a check that kumparan treats the session as logged in.
// Usage : node scripts/import-session.mjs
import fs from 'node:fs';
import { chromium, devices } from '@playwright/test';

const COOKIES = '.auth/cookies.json';
const LOCAL = '.auth/localStorage.json';
const OUT = '.auth/user.json';

const sameSiteMap = { no_restriction: 'None', none: 'None', lax: 'Lax', strict: 'Strict', unspecified: 'Lax' };

/** "Copy as cURL (bash)" from DevTools Network -> Cookie-Editor-like list. */
function cookiesFromCurl(text) {
  const header =
    text.match(/-H\s+'cookie:\s*([^']*)'/i)?.[1] ??
    text.match(/-b\s+'([^']*)'/)?.[1] ??
    text.match(/--cookie\s+'([^']*)'/)?.[1];
  if (!header) throw new Error('No cookie header found in .auth/curl.txt (copy a request to graphql-v4.kumparan.com)');
  const expiry = Math.round(Date.now() / 1000) + 30 * 24 * 3600;
  return header.split(/;\s*/).filter(Boolean).map((pair) => {
    const i = pair.indexOf('=');
    return { name: pair.slice(0, i), value: pair.slice(i + 1), domain: '.kumparan.com', path: '/',
      expirationDate: expiry, secure: true, sameSite: 'lax' };
  });
}

// Merge every .auth/curl*.txt (e.g. curl.txt from a GraphQL call + curl-doc.txt from the page request).
// Oldest first, so cookies from the most recently pasted file win when names repeat (stale exports never override fresh ones).
const curlFiles = fs.readdirSync('.auth').filter((f) => /^curl.*\.txt$/.test(f)).map((f) => `.auth/${f}`)
  .sort((a, b) => fs.statSync(a).mtimeMs - fs.statSync(b).mtimeMs);
const fromCurl = curlFiles.flatMap((f) => {
  try { return cookiesFromCurl(fs.readFileSync(f, 'utf8')); } catch { return []; }
});
const raw = fromCurl.length
  ? [...new Map(fromCurl.map((c) => [c.name, c])).values()]
  : fs.existsSync(COOKIES)
    ? JSON.parse(fs.readFileSync(COOKIES, 'utf8'))
    : (() => { throw new Error(`No cookie header in ${curlFiles.join(', ') || '.auth/curl*.txt'}: copy the kumparan.com page (Doc) request as cURL (bash) into .auth/curl-doc.txt`); })();
const cookies = raw
  .filter((c) => c.domain.replace(/^\./, '').endsWith('kumparan.com'))
  .map((c) => ({
    name: c.name,
    value: c.value,
    domain: c.domain,
    path: c.path || '/',
    expires: c.expirationDate ? Math.round(c.expirationDate) : -1,
    httpOnly: !!c.httpOnly,
    secure: !!c.secure,
    sameSite: sameSiteMap[String(c.sameSite ?? 'lax').toLowerCase()] ?? 'Lax',
  }));

const origins = [];
if (fs.existsSync(LOCAL)) {
  const ls = JSON.parse(fs.readFileSync(LOCAL, 'utf8'));
  const localStorage = Object.entries(ls).map(([name, value]) => ({ name, value: String(value) }));
  origins.push({ origin: 'https://kumparan.com', localStorage }, { origin: 'https://m.kumparan.com', localStorage });
}
fs.writeFileSync(OUT, JSON.stringify({ cookies, origins }, null, 2));
console.log(`Wrote ${OUT}: ${cookies.length} kumparan cookies, ${origins.length ? 'with' : 'without'} localStorage`);

const browser = await chromium.launch();
for (const [name, dev] of [['desktop', devices['Desktop Chrome']], ['mobile', devices['Pixel 7']]]) {
  const ctx = await browser.newContext({ ...dev, storageState: OUT });
  const page = await ctx.newPage();
  const current = page
    .waitForResponse((r) => /graphql/.test(r.url()) && (r.request().postData() ?? '').includes('FindCurrentUser'), {
      timeout: 30_000,
    })
    .then((r) => r.text())
    .catch(() => '');
  await page.goto('https://kumparan.com/', { waitUntil: 'load' });
  const body = await current;
  const authenticated = body.includes('FindCurrentUser') && !body.includes('Unauthenticated');
  console.log(`${name}: authenticated=${authenticated}`);
  await ctx.close();
}
await browser.close();
