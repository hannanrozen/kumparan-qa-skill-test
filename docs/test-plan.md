# Test Plan & Risk Analysis: kumparan.com (Desktop & Mobile)

| Item | Value |
|---|---|
| Application | kumparan.com (desktop) and m.kumparan.com (mobile site) |
| Environment | Production (read-only usage) |
| Test window | 27 to 29 Nov 2026 |
| Tooling | Manual + exploratory sessions, Playwright 1.65 (TypeScript), Playwright Test Agents |
| Test case file | [`test-cases.xlsx`](test-cases.xlsx) |
| Findings | [`bug-report.md`](bug-report.md) |
| Execution summary | [`execution-report.md`](execution-report.md) |

## 1. Scope

Core reader functions stated in the brief, on both layouts:

| Area | In scope |
|---|---|
| Authentication | Login page validation, valid login, invalid login, logout, session persistence, login entry points |
| Article | View article and metadata, like/unlike, share (copy link, WhatsApp), comment page, report form |
| Authorization | Guest access to like / comment / report; logged-in only actions |
| Navigation | Homepage, headline → article, channel navigation, mobile sidebar, theme toggle |
| Search | Keyword search, no-result state, input safety |
| Error handling | 404 article, pre-hydration interaction, network failure (exploratory) |
| Parity | Each core function must remain usable on desktop and mobile even though layout differs |
| API (Task D) | GraphQLZero public endpoint: queries, mutations, negative cases |

## 2. Out of scope

- Actually submitting comments or reports (brief rule). Tests stop at the form state; an automatic network guard aborts any kumparan GraphQL mutation as a safety net.
- Social login completion (Google / Facebook / phone OTP): third-party flows, only the entry buttons are checked.
- Registration and password reset completion (would create or change real accounts).
- kumparanPLUS subscription and payment, "Buat Tulisan" (content creation), notifications.
- Ads correctness, analytics tags, performance/load, accessibility audit, visual regression.
- Native apps; Safari/WebKit engine (iPhone viewport is emulated on Chromium, see Assumptions).

## 3. Assumptions

1. Production is the only available environment. All tests are non-destructive. The only state change that is allowed is like, and it is reverted inside the same test.
2. The tester provides one **active** kumparan account (email + password) in `test-data/accounts.json`.
3. kumparan protects login with **Cloudflare Turnstile**. The challenge does not complete in headless browsers, so the Masuk button stays disabled. We do not bypass or automate CAPTCHA. A one-time headed login (`npm run auth:save`) stores a session (`storageState`) that logged-in tests reuse.
4. Server-side messages for wrong password or unregistered email can only be triggered after Turnstile passes, so these cases are executed manually in a headed browser.
5. The mobile site is served at `m.kumparan.com` and detected from the user agent. Playwright device descriptors (Pixel 7, iPhone 14) are a valid stand-in for real devices for functional checks.
6. WebKit system libraries are not installed on the test machine. The iPhone 14 profile (viewport, UA, touch) therefore runs on Chromium. Safari rendering differences are a documented residual risk.
7. Article content changes every hour, so tests pick a live article at runtime with a pinned fallback (`test-data/web.json`) and never assert article-specific text.

## 4. Dependencies

| Dependency | Impact if unavailable | Mitigation |
|---|---|---|
| Active kumparan account | Logged-in cases (like, comment as user, logout) cannot run | Tests auto-skip with a clear reason |
| Turnstile solved once by a human | No saved session | `npm run auth:save` (headed) |
| kumparan production availability / rate limits | Timeouts, flaky runs | Low worker count (2), retries with trace, ads blocked |
| `data-qa-id` attributes in the frontend | Locators break | Page Object layer; role/text fallback |
| GraphQLZero uptime | API suite fails | Run separately (`npm run test:api`) |
| Real User Agent | Headless UA receives markup without `data-qa-id` | Always use Playwright device descriptors |

## 5. Test data

| Data | Source | Notes |
|---|---|---|
| Valid account | `test-data/accounts.json` (git-ignored) | Copy from `accounts.example.json` |
| Unregistered email / wrong password | `accounts.json` → `invalid` | Used for manual negative login |
| Article under test | Discovered from `/kumparannews` per worker | Fallback in `web.json` |
| Invalid emails | Inline in spec | `notanemail`, `user@`, `@domain.com`, `user@domain` |
| Password boundary | Inline | 7 chars (reject) / 8 chars (accept) |
| Report "Lainnya" boundary | `web.json` | 79 / 80 / 100 chars (cap = 80) |
| Search keywords | `web.json` | existing keyword, no-result keyword, HTML payload |

## 6. Risk analysis

Risk score = Likelihood (1-3) × Impact (1-3). Priority follows the score: P1 ≥ 6, P2 = 3 or 4, P3 ≤ 2.

| # | Risk | Likelihood | Impact | Score | Priority | Covered by |
|---|---|---|---|---|---|---|
| R1 | Valid user cannot log in, or session lost after refresh | 2 | 3 | 6 | P1 | AUTH-08, AUTH-10, AUTH-11 |
| R2 | Invalid credentials accepted, or rejected without a clear message | 2 | 3 | 6 | P1 | AUTH-02..05, AUTH-09, AUTH-09B |
| R3 | Guest can perform logged-in actions (like, comment) | 2 | 3 | 6 | P1 | ART-04, CMT-03 |
| R4 | Article page does not render title/body on a layout | 2 | 3 | 6 | P1 | ART-01, NAV-02 |
| R5 | Core function missing on mobile layout (parity) | 2 | 3 | 6 | P1 | Every spec runs on 3 device projects |
| R6 | Logout does not end session | 1 | 3 | 3 | P2 | AUTH-12, AUTH-13 |
| R7 | Like count / state wrong after toggle | 2 | 2 | 4 | P2 | ART-10, ART-11 |
| R8 | Share produces wrong URL (traffic loss) | 2 | 2 | 4 | P2 | SHR-01, SHR-02 |
| R9 | Report form accepts invalid input / loses user | 2 | 2 | 4 | P2 | RPT-02..09 |
| R10 | Search fails or renders injected markup | 1 | 3 | 3 | P2 | SRC-01..04 |
| R11 | Broken URLs show an unhandled error page | 1 | 2 | 2 | P3 | ERR-01 |
| R12 | Cosmetic: theme toggle, links on login page | 1 | 1 | 1 | P3 | NAV-05, AUTH-15/16 |

## 7. Approach

1. **Exploration first**: map the DOM of both layouts, list every `data-qa-id`, and probe each function as a guest. The findings fed the test cases and the locator strategy. Main points: about 190 `data-qa-id` per page, a different container on mobile, Turnstile on login, and the share button opening via `window.open`.
2. **Test design**: SPKOG thinking (Given / When / Then), one behaviour per case. Coverage types: positive, negative, boundary, authorization, state change, data validation, error handling, exploratory.
3. **Execution**: automated cases run on 3 device projects (desktop 1440×900, Pixel 7, iPhone 14). Manual cases (Turnstile-gated) are run headed by the tester. Exploratory charters are time-boxed to 30 minutes each (see the "Exploratory" sheet).
4. **Reporting**: defects get a severity, steps, actual/expected and evidence. Known defects stay visible in automation through `test.fail()` with an `issue` annotation, so the suite stays green while the defect is open and flags when it gets fixed.

## 8. Entry & exit criteria

**Entry**: site reachable; account available (for logged-in cases); test cases reviewed.

**Exit**:
- 100% of P1 cases executed on desktop **and** mobile.
- ≥ 90% of P2 cases executed.
- No open Critical/High defect on P1 flows, or each one is accepted with a workaround.
- Every failed case has a defect report with evidence.
- Automated suite green (expected failures only for documented open defects) on 2 consecutive runs.

## 9. Deliverables

| Deliverable | Location |
|---|---|
| Test plan & risk analysis | `docs/test-plan.md` |
| Test cases + execution results + exploratory charters | `docs/test-cases.xlsx` |
| Defect report | `docs/bug-report.md` |
| Execution summary | `docs/execution-report.md` |
| Automation strategy | `docs/automation-strategy.md` |
| Playwright Agent prompts & review | `docs/agent-prompts.md` |
| Automation code | `tests/web`, `tests/agent`, `tests/api` |
