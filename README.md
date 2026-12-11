# kumparan QA Engineer Skill Test

Manual test design and Playwright automation (TypeScript) for **kumparan.com** on desktop and mobile, plus GraphQL API tests.
The original brief is not included in this repository.

| Task | Deliverable |
|---|---|
| A. Test cases & risk analysis | [`docs/test-plan.md`](docs/test-plan.md) · [`docs/test-cases.xlsx`](docs/test-cases.xlsx) · [`docs/bug-report.md`](docs/bug-report.md) · [`docs/execution-report.md`](docs/execution-report.md) |
| B. Playwright web (desktop & mobile) | [`tests/web/`](tests/web) · [`docs/automation-strategy.md`](docs/automation-strategy.md) |
| C. Playwright Agent | [`tests/agent/`](tests/agent) · [`specs/`](specs) · [`docs/agent-prompts.md`](docs/agent-prompts.md) |
| D. Playwright API (GraphQL) | [`tests/api/`](tests/api) |

## Notes from me

The login page uses Cloudflare Turnstile, and I couldn't get any of my automated browsers past it, even after manually ticking the checkbox. Rather than trying to bypass the CAPTCHA, I decided to use a session exported from my regular Chrome browser for tests that require login. The downside is that the session eventually expires, so those tests are skipped when the session is no longer valid.

One issue I didn't expect to find was on mobile. When I tapped the like button around four times quickly, the UI showed it as unliked, even though the server had actually saved the like. I only managed to reproduce this once, so I reported it as BUG-07 with that limitation noted.

I also made a mistake while exploring the app. I had a manual script that I thought would prevent any write actions, but it ended up posting three comments using my account, including two empty ones. I deleted them about 20 minutes later and mentioned what happened in the bug report. After that, I changed the guard so that all write actions are blocked by default.

If I had more time, I'd refactor the Playwright Agent specs into page objects, similar to what I did in Task B. I'd also spend more time investigating BUG-07 to understand why it only happens occasionally.

## Setup

Requirements: Node.js 18+ (tested on 24), about 1 GB RAM free per worker.

```bash
npm install
npx playwright install chromium
```

### Account (only for logged-in tests)

kumparan protects login with Cloudflare Turnstile. It is invisible in a normal browser but rejects automated browsers even when a human ticks it, so the session is imported from your own Chrome (never bypassed):

1. Copy `test-data/accounts.example.json` to `test-data/accounts.json` and fill in your account (git-ignored).
2. Log in to kumparan.com in your everyday Chrome.
3. DevTools → Network → filter **Doc** → reload → right-click the `kumparan.com` request → **Copy → Copy as cURL (bash)**.
4. Paste into `.auth/curl-doc.txt` (git-ignored, treat it like a password).
5. `node scripts/import-session.mjs` → writes `.auth/user.json` and verifies login on desktop + mobile.

Logged-in tests check the session with the server first and **skip** with a message when it is missing or expired.
Tokens expire/rotate: re-export right before a logged-in run. `npm run auth:save` (headed) remains for environments without Turnstile.

## Run

```bash
# run
npm test                  # desktop + Android + iPhone + API
npm run test:desktop      # web, Desktop Chrome 1440x900
npm run test:mobile       # web, Pixel 7 + iPhone 14
npm run test:api          # GraphQL API (GraphQLZero)
npm run test:agent        # Playwright Agent generated tests (Task C)
npm run test:logout       # destructive session test, run last
WORKERS=1 npm test        # low-memory machines

# filter
npx playwright test --grep @smoke                   # tags: @smoke @auth @session @search @report @comment @share @nav @authz @security @error
npx playwright test --grep-invert @session          # skip logged-in tests
npx playwright test -g "AUTH-06"                    # one test case by id
npx playwright test --project=mobile-android        # one project
npx playwright test --last-failed                   # re-run failures only

# debug
npx playwright test --ui                            # UI mode: timeline, DOM snapshots, watch
npx playwright test --headed -g "NAV-02"            # watch the browser
npx playwright test --debug -g "NAV-02"             # step through with the Inspector

# report and traces
npm run report                                      # HTML report (traces + screenshots kept on failure)
npx playwright show-trace test-results/<test-folder>/trace.zip

# codegen (always with a device or viewport: the default HeadlessChrome UA gets markup without data-qa-id)
npx playwright codegen --viewport-size=1440,900 --test-id-attribute=data-qa-id https://kumparan.com
npx playwright codegen --device="Pixel 7" --test-id-attribute=data-qa-id https://kumparan.com
npx playwright codegen --load-storage=.auth/user.json --viewport-size=1440,900 https://kumparan.com
```

### kumparan redesign (December 2026)

kumparan shipped a new web UI after the first execution (27-29 Nov). On 11 Dec the suite was updated to it:
desktop and m.kumparan.com now share one component set, like became an emoji reaction, comments open in a
panel on the article, search moved into a header overlay, and several inputs lost their `data-qa-id`.
What changed per test case is in `docs/execution-report.md` section 7.

## Projects

| Project | Device | Notes |
|---|---|---|
| `desktop-chrome` | Desktop Chrome 1440×900 | |
| `mobile-android` | Pixel 7 | served from m.kumparan.com |
| `mobile-iphone` | iPhone 14 (on Chromium) | WebKit libs not installed, see strategy doc |
| `agent-desktop` / `agent-mobile` | as above | runs `tests/agent/*.spec.ts` |
| `api` | n/a | GraphQLZero `https://graphqlzero.almansi.me/api` |
| `auth-save` | headed desktop | one-time session capture |
| `logout` | desktop | on demand only |

## Safety rules built into the suite

- Comments and reports are **never submitted**. An automatic fixture aborts every kumparan GraphQL mutation (`blockedMutations`).
- The only write, a reaction (formerly like), is reverted in `finally`.
- Ads and analytics are blocked for stability. Share uses a stubbed `window.open`, so no external site is opened.

## Rebuild the test case sheet

```bash
python3 scripts/build_test_cases.py     # needs openpyxl
```

## Bug evidence

```bash
node scripts/capture-evidence.mjs       # BUG-01, BUG-02 screenshots
node scripts/repro-bug-03.mjs           # BUG-03 reproduction
node scripts/probe-mobile-guest.mjs     # mobile guest checks: AUTH-17, SRC-04, SRC-05, NAV-05
node scripts/probe-mobile-session.mjs   # mobile logged-in checks: ART-12, AUTH-12, AUTH-13 (logs out at the end)
```
