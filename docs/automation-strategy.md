# Automation Strategy

## 1. Architecture

```
playwright.config.ts          projects: desktop-chrome, mobile-android, mobile-iphone,
                              agent-desktop, agent-mobile, api, auth-save, logout
tests/web/pages/              Page Objects (one class per page, layout-aware through isMobile)
tests/web/fixtures/test.ts    custom fixtures (see §3)
tests/web/fixtures/auth.ts    saved-session helpers
tests/web/setup/auth.setup.ts one-time headed login → .auth/user.json
tests/web/specs/              Task B specs (tagged @smoke, @auth, @article, @report, ...)
tests/agent/                  Task C seed + agent-generated specs
tests/api/                    Task D GraphQL helpers + specs
test-data/                    web.json (static data), accounts.json (secret, git-ignored)
```

One spec runs on every device project. Layout differences (burger menu, `main-content` vs `main-section`, trending widget) live **only in Page Objects**, so specs read like the business rule ("guest reaches login from the header") and not like a layout script.

## 2. Locator strategy

1. **`data-qa-id` first.** `testIdAttribute: 'data-qa-id'` in the config makes `page.getByTestId('btn-like')` resolve `[data-qa-id="btn-like"]`. Exploration found ~190 ids per page on both layouts.
2. Ids are **reused** across components (`title`, `image`, `btn-report` is both the footer link and the form submit), so locators are **scoped** to a container: `main.getByTestId('btn-report')`, `shareWrapper.getByTestId('copy-circle')`.
3. When no id exists: role/text (`getByRole('link', { name: 'News' })`, `getByText('Laporkan Konten')`) or a stable structural child of an id (`input-comment` → `textarea`).
4. Ids that change with state are handled explicitly: the password eye icon switches `eye` ↔ `eye-off`, so the toggle uses its stable wrapper `right-add-on` and asserts the icon.
5. Never used: generated CSS classes (`Viewweb__StyledView-sc-…`), nth-child chains, XPath.

## 3. Fixtures, isolation & data state

| Fixture | Scope | Purpose |
|---|---|---|
| `blockThirdParty` (auto) | test | Aborts ad/analytics hosts. Removes click-intercepting overlays and long network tails. |
| `blockedMutations` (auto) | test | Aborts every kumparan GraphQL **mutation** and records it. Enforces "never submit comment/report" even if a test or the agent clicks the wrong button. Opt-in with `test.use({ allowMutations: true })` (only the like/unlike test). |
| `articlePath` | worker | Picks a live article from `/kumparannews` once per worker (fallback in `web.json`). Tests never depend on article-specific text. |
| `home`, `login`, `article`, `comment`, `report`, `search` | test | Page Objects built with the current `isMobile`. |
| `openedUrls` | test | Stubs `window.open` and returns what was opened, so share tests assert the WhatsApp URL without leaving the site. |
| `storageState` | describe | Logged-in specs load `.auth/user.json`. If missing, they **skip** with a clear message instead of failing. |

**Isolation:** each test gets a fresh browser context (cookies, storage, clipboard), so guest tests never see a session and logged-in tests never leak into guest ones.

**Data cleanup:** the only write we allow is like. ART-10 wraps it in `try/finally` and always unlikes, then asserts the counter is back to the original value. Logout is in its own on-demand project (`npm run test:logout`), because it may invalidate the shared saved session.

## 4. Parallel execution

- `fullyParallel: true`: every test is independent, so tests are distributed across workers individually, not per file.
- Workers default to 2 (`WORKERS=n` to override). The target is a production site: a small worker count avoids rate limiting or bot protection and still finishes the suite in a few minutes. On a low-memory machine use `WORKERS=1`; each Chromium needs about 300 to 500 MB.
- Device projects run in the same invocation. CI can shard them: `npx playwright test --shard=1/3`.
- The API project has no browser and can run in parallel with anything.

## 5. Timeouts

| Setting | Value | Why |
|---|---|---|
| test | 60 s | Covers a slow production page plus a few steps |
| expect | 10 s | Web-first assertions retry until true. No fixed sleeps anywhere. |
| action | 15 s | Fails fast on a covered or disabled element |
| navigation | 45 s | Production first-load on a cold CDN |
| auth-save | 5 min | A human solves Turnstile |

Navigation waits for `load`, not `domcontentloaded`. kumparan ignores clicks before React hydrates: radios do nothing and the search form does a native GET (BUG-03). With third-party hosts blocked, `load` fires in about 1 s.

## 6. Retries & flaky-test handling

- `retries: 1` locally, `2` on CI. `trace: 'retain-on-failure'` and screenshots on failure. A retried-then-passed test is reported as **flaky** in the HTML report and is not counted as passed silently.
- Prevention: web-first assertions (`toBeVisible`, `toHaveURL`, `expect.poll`), no `waitForTimeout`, ads blocked, dynamic data avoided, state toggles reverted.
- Triage: a flaky test is opened in the trace viewer (`npx playwright show-trace`). If the root cause is the test (timing, locator), fix it now. If it is the environment (prod slowness), tag it `@flaky` and track it. If it is the product, it is a bug.
- Known defects use `test.fail()` with an `issue` annotation (RPT-06, RPT-09). The suite stays green, and when the defect is fixed the test turns red ("expected to fail but passed"), which reminds us to remove the marker.
- `--repeat-each=3` is used before merging a new test to catch flakiness early.

Example of a flaky root cause found and fixed during this work: report radios clicked right after `domcontentloaded` sometimes had no effect. The fix was to wait for `load` in `BasePage.open()`, not to add a retry.

## 7. Authentication strategy

kumparan's login uses Cloudflare Turnstile, which never issues a token in headless mode. We do **not** try to bypass CAPTCHA. Instead:

1. `npm run auth:save` opens a headed browser, fills credentials from `test-data/accounts.json`, and waits for the human to pass Turnstile and press Masuk.
2. The session is saved to `.auth/user.json` (git-ignored) and reused through `storageState`.
3. Login form validation (client side) is fully automated. Server-side wrong-credential messages are manual cases (AUTH-09, AUTH-09B).

For CI, the recommended approach is to ask the kumparan team for a test-environment Turnstile **test sitekey** (always passes) or a pre-provisioned session token for a test account.

## 8. Running & maintaining

```bash
npm test                 # web (3 devices) + api
npm run test:desktop     # desktop only
npm run test:mobile      # Android + iPhone
npm run test:api         # GraphQL
npx playwright test --grep @smoke
npx playwright test --grep @report --project=mobile-android
npm run report           # HTML report with traces
```

Adding a test:
1. Add the case to `scripts/build_test_cases.py` with a new ID.
2. If a new element is needed, add a getter to the Page Object, using `data-qa-id` first.
3. Write the spec with the ID in the title (`'RPT-11 …'`) and a tag.
4. Run with `--repeat-each=3` on all three device projects.

## 9. Known limitations

- iPhone 14 runs on Chromium (WebKit OS libraries not installed), so Safari engine bugs are not covered.
- Logged-in tests need a human-assisted session refresh when the session expires.
- Production content changes constantly. Tests assert structure and behaviour, never specific headlines.
