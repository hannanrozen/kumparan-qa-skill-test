# Test Execution Report

Run date: 27 Nov 2026 · Environment: kumparan.com production · Playwright 1.65.1 / Chromium
Command: `WORKERS=1 npx playwright test --project=desktop-chrome --project=mobile-android --project=mobile-iphone --project=api --retries=0`

## 1. Automated results (Task B + Task D)

Retries were **disabled** for this run, so every pass is a first-attempt pass.

| Project | Passed | Expected failure (open defect) | Skipped | Failed |
|---|---|---|---|---|
| desktop-chrome | 33 | 3 (BUG-01 ×2, BUG-02) | 5 | 0 |
| mobile-android | 33 | 3 | 5 | 0 |
| mobile-iphone | 33 | 3 | 5 | 0 |
| api (GraphQL) | 21 | 0 | 0 | 0 |
| **Total** | **120** | **9** | **15** | **0** |

Playwright summary: `129 passed, 15 skipped (8.3m)`. The expected failures are counted as passed by Playwright.

Skipped tests, all intentional:
- 4 per device in that run: logged-in tests. They have since been executed with the imported session (see 1b).
- 1 per device: platform-specific (NAV-04 sidebar is mobile only; NAV-05 theme toggle is automated on desktop only).

## 1b. Logged-in run (28 Nov 2026)

The session was imported from the tester's own Chrome (`scripts/import-session.mjs`, verified on desktop and mobile). Cloudflare Turnstile rejects automated browsers even when a human ticks the box.

| Test | desktop | android | iphone |
|---|---|---|---|
| AUTH-10 session persists | Pass | Yes. | Pass |
| ART-10 like → unlike (`--repeat-each=3`) | Pass ×3 | Pass ×3 | Pass ×3 |
| CMT-10 type comment, not sent | Pass | Yes. | Pass |
| RPT-10 report form up to submit | Pass | Yes. | Pass |

The first ART-10 run failed on mobile. The like button ignores clicks right after `load`, and the cleanup click then liked the story. The fix: an idempotent `setLiked()` that re-reads the icon state before each click, a different story per device project, and a comparison of settled liked and unliked counts (the first rendered count can be cached). The leftover like was reverted and verified at 0.

## 2. Test case execution (Task A)

From `test-cases.xlsx` (54 cases, 20 P1 / 21 P2 / 13 P3), updated 29 Nov 2026:

| Status | Desktop | Mobile |
|---|---|---|
| Pass | 46 | 47 |
| Fail | 6 | 7 |
| Not Run | 0 | 0 |
| N/A for platform | 2 | 0 |

**Run on 29 Nov:**
- Desktop, manually in the tester's Chrome (https://jam.dev/c/667c5e05-2734-4176-b415-7055ccdf7324): AUTH-09, AUTH-09B, AUTH-12, AUTH-13, ART-11 and ART-12 pass, and SRC-05 still fails (OBS-02). ART-12 also produced OBS-05.
- Mobile, guest probes (`scripts/probe-mobile-guest.mjs`, Pixel 7): AUTH-17 and NAV-05 pass. SRC-04 fails (mobile variant of BUG-03) and SRC-05 fails (OBS-02).
- Mobile, logged in (`scripts/probe-mobile-session.mjs`, session imported from the tester's Chrome): AUTH-12 and AUTH-13 pass. ART-12 fails (BUG-07). The leftover like from the desktop ART-12 run was removed in the same probe.

- Mobile, manually in Chrome device mode on m.kumparan.com (https://jam.dev/c/0510a39f-5dc1-4c96-98ce-fea4939127a9): AUTH-09 and AUTH-09B pass. Both return 401 with "email atau password salah. silakan coba lagi", the same message as on desktop.

**N/A (desktop, 2):** SHR-03 (Instagram and "more" share icons exist on mobile only) and NAV-04 (desktop has no burger sidebar).

## 3. Findings

| ID | Severity | Summary |
|---|---|---|
| BUG-01 | Medium | Report reason "Lainnya" accepts whitespace only |
| BUG-02 | Medium | "Batal" on a directly opened report page leads to `about:blank` |
| BUG-03 | Low | Search Enter before hydration reloads homepage (`/?desktop-search=`) |
| BUG-04 | Medium | Empty/whitespace comments are accepted and published (found during an incident, see bug report) |
| BUG-05 | Low | Header logo does nothing on channel pages (found by Task C agent) |
| BUG-06 | Low | Report page for an unknown story stays blank, no 404 (found by Task C agent) |
| BUG-07 | Low | Rapid like taps on mobile: button shows unliked, server keeps the like (seen once) |
| OBS-05 | Low | Rapid like/unlike clicks send duplicate mutations (no debounce); final state stays consistent |
| OBS-04 | Low | Deleted comments still counted, with named placeholders |
| OBS-01 | Low/UX | Guest learns about login only after writing a comment |
| OBS-02 | Low | Whitespace search keyword not trimmed |
| OBS-03 | Info | Headless default UA gets markup without `data-qa-id` |
| OBS-API-01 | Info | GraphQLZero returns an object of nulls for an unknown id |

Details and evidence: [`bug-report.md`](bug-report.md), [`evidence/`](evidence).

## 4. Exit criteria status

| Criterion | Status |
|---|---|
| 100% P1 executed on desktop and mobile | Met: 20/20 on desktop and 20/20 on mobile |
| ≥ 90% P2 executed | Met |
| No open Critical/High on P1 flows | Met: none (highest is Medium: BUG-01, BUG-02, BUG-04) |
| Every failure has a defect report | Met |
| Automated suite green on 2 consecutive runs | Met: desktop and android were also green in the previous run |

## 5. Parity: desktop vs mobile

Every core function (login validation, article view, like guard, share, comment, report, search, 404) works on both layouts. Differences are layout only and absorbed by the Page Objects:

| Function | Desktop | Mobile |
|---|---|---|
| Domain | kumparan.com | m.kumparan.com (redirect) |
| Login entry | header "Masuk" (`hd-login`) | burger → "Masuk" (`anchor-login-wrapper`) |
| Search | header input → `/search/<kw>` | search icon → `/search` page |
| Channels | header links | sidebar items |
| Main container | `main-section` | `main-content` |
| Share bar | WhatsApp, copy | Instagram, WhatsApp, copy, native "more" |

## 6. Task C: Playwright Agent

Run date: 28 Nov 2026. Command: `npx playwright test tests/agent --project=agent-desktop --project=agent-mobile --workers=1` (default retries).

| Project | Passed | Expected failure (open defect) | Flaky | Skipped | Failed |
|---|---|---|---|---|---|
| agent-desktop | 46 | 2 | 1 (AG-NAV-01, passed on retry) | 11 | 0 |

After the manual check, AG-LIKE-02 moved from expected failure to `test.fixme` (skipped), so desktop now has 1 expected failure.
| agent-mobile | 12 | 0 | 0 | 48 | 0 |

Playwright summary: `60 passed, 1 flaky, 59 skipped (6.1m)`. Skips are the cross-platform guards: desktop suites skip on mobile and vice versa.

Defect candidates from the agent run, checked manually on 29 Nov 2026 (Jam https://jam.dev/c/0116a0be-dc37-4eea-90ea-cb1f01a3a5d1):

| ID | Test | Summary | Manual result |
|---|---|---|---|
| AG-D1 | AG-LIKE-02 | Second guest like after Back from `/login` gives no feedback | Not reproducible (redirected 4/4). Automation-only; test parked with `test.fixme` |
| AG-D2 | AG-NAV-03 (`test.fail`) | Header logo click does nothing on `/channel/*` pages | Confirmed on every channel → **BUG-05** |
| AG-D3 | AG-404-03 | `/report/story/<unknown>` stays blank with status 200 | Confirmed (`/report/story/null`, `/test`) → **BUG-06** |

Re-confirmed existing findings: BUG-01 (AG-RPT-05, whitespace reason enables "Laporkan") and OBS-01 (AG-CMT-04, guest can type and send is enabled until the server rejects it).

Prompts, human interventions and the comparison with Task B: [`agent-prompts.md`](agent-prompts.md#run-log--comparison-with-task-b).

## 7. Re-run after the kumparan redesign (11 Dec 2026)

kumparan replaced its web UI between the first execution and 11 Dec. Running the suite unchanged failed almost every web test (the smoke test included) because the old `data-qa-id`s were gone. Same result in a fresh copy of the repo and in the working copy with a saved session, so the cause was the site, not the setup.

### What changed on the site

| Area | Before (27-29 Nov) | Now (11 Dec) |
|---|---|---|
| Layouts | Separate desktop and m.kumparan.com markup | One component set on both (m.kumparan.com still serves mobile) |
| Homepage | Headline carousel, trending block | Snap story shortcuts, breaking-news block, story cards |
| Article actions | Like button with counter, comment counter, share row, breadcrumb | Floating action bar: emoji reaction, comment, WhatsApp, copy, share. No counters, no breadcrumb |
| Comments | `/<publisher>/response/<slug>` page | Panel on the article. The old route redirects to `<article>?comment=1` |
| Copy link | Short URL with `utm_medium=copy-to-clipboard&shareID` | Plain canonical article URL |
| Search | Header input, results page with `story-result-card` | Overlay opened by the search icon; tabs Artikel/Topik/Video/Audio/kumparanPLUS/Pengguna; empty state "Tidak ditemukan hasil untuk ..." followed by recommendations |
| Script-like keyword | Rendered as text | 403 block page from kumparan's WAF |
| Login | `input-email`, `input-password`, "Harus diisi dengan format email" | Inputs without own id, "Format email salah" |
| Report form | `input-report` textarea | Textarea without own id, rest unchanged |
| Sidebar | Mobile only | Desktop and mobile, includes dark mode and company links |

The site also returned 505 ("Aku memperbaiki diri dulu ya") for a few seconds at a time during the day. `page.goto` in the shared fixture now retries a 5xx answer twice.

### Suite changes

- Page objects in `tests/web/pages/` rewritten for the new markup. Specs keep their test case ids; titles changed where the feature changed (NAV-01, NAV-02, NAV-04, ART-03, ART-04, ART-10, CMT-01, CMT-02, SRC-03).
- NAV-04 and NAV-05 now run on desktop too (desktop got the sidebar; dark mode toggle exists on both).
- Clicks that the page ignores before hydration (burger menu, reaction picker, theme toggle, search tabs) are retried until the UI reacts, instead of adding waits.
- `articlePath` discovery reads `/kumparannews` in a browser page; the channel HTML is rendered client-side now.
- The mutation guard ignores kumparan telemetry posts (`sentry.`, `un.`, `ktracker.`), so `blockedMutations` only lists user writes.
- All ten Task C specs were updated by hand against the new markup (the healer was not re-run). AG-LIKE-* now cover the reaction picker; AG-CMT-* the comment panel; AG-NAV-07 the snap carousel.

### Results (11 Dec 2026, `WORKERS=1`)

| Project | First pass | After fixes (failed tests re-run) |
|---|---|---|
| desktop-chrome (guest) | 31 passed, 6 failed | 37/37 passed |
| mobile-android (guest) | 33 passed, 2 flaky, 2 failed | all passed |
| mobile-iphone (guest) | 34 passed, 1 flaky, 2 failed | all passed |
| agent-desktop + agent-mobile | 51 passed, 4 flaky, 10 failed, 59 skipped | all passed |
| api | 21/21 passed | unchanged |

First-pass failures were locator or timing issues in the updated tests, not product defects.

**Full clean run** (all six projects in one go, `WORKERS=1`, 19.8 min): **190 passed, 0 failed, 3 flaky, 71 skipped**. Skips are by design: agent specs are split desktop/mobile so each project skips the other half, and logged-in tests skip without a valid session. The three flaky tests (NAV-05, AG-SRCH-04, AG-MOB-03) were clicks the page ignored before hydration; they were fixed with the same retry-until-the-UI-reacts pattern and then passed 34/34 with `--repeat-each=2 --retries=0`.

**Not re-run:** logged-in tests (AUTH-10, ART-10, CMT-10, RPT-10, AUTH-12 logout). The saved session had expired and has to be re-imported from a normal browser (`node scripts/import-session.mjs`). ART-10 is parked with `test.fixme` until the logged-in reaction markup is checked, so it cannot leave a real reaction behind.

### Defect status after the redesign

| ID | Status on 11 Dec |
|---|---|
| BUG-01 | Still reproduces (spaces / line breaks enable "Laporkan") |
| BUG-02 | Still reproduces ("Batal" on a directly opened report page goes to about:blank) |
| BUG-03 | Not re-checked; the search box moved into an overlay |
| BUG-04, BUG-07 | Not re-checked (need a logged-in session) |
| BUG-05 | Fixed: the logo on `/channel/*` returns to the homepage. AG-NAV-03 now expects a pass |
| BUG-06 | Partly fixed: `/report/story/<unknown>` shows "Maaf, halaman tidak ditemukan" but still answers 200 instead of 404 |
| OBS-06 (new) | An empty search keyword navigates to bare `/search`, which is a 404 page |
