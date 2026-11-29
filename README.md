# kumparan QA Engineer Skill Test

Manual test design and Playwright automation (TypeScript) for **kumparan.com** on desktop and mobile, plus GraphQL API tests.
The original brief is not included in this repository.

| Task | Deliverable |
|---|---|
| A. Test cases & risk analysis | [`docs/test-plan.md`](docs/test-plan.md) · [`docs/test-cases.xlsx`](docs/test-cases.xlsx) · [`docs/bug-report.md`](docs/bug-report.md) · [`docs/execution-report.md`](docs/execution-report.md) |
| B. Playwright web (desktop & mobile) | [`tests/web/`](tests/web) · [`docs/automation-strategy.md`](docs/automation-strategy.md) |
| C. Playwright Agent | [`tests/agent/`](tests/agent) · [`specs/`](specs) · [`docs/agent-prompts.md`](docs/agent-prompts.md) |
| D. Playwright API (GraphQL) | [`tests/api/`](tests/api) |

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
npm test                  # desktop + Android + iPhone + API
npm run test:desktop
npm run test:mobile
npm run test:api
npm run test:agent        # Playwright Agent generated tests
npm run test:logout       # destructive session test, run last
npx playwright test --grep @smoke
WORKERS=1 npm test        # low-memory machines
npm run report            # open HTML report (traces on failures)
```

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
- The only write, like, is reverted in `finally`.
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
