# Defect & Observation Report: kumparan.com

Environment: production, 27 Nov 2026 · Chromium 1.65 (Playwright) · Desktop 1440×900, Pixel 7, iPhone 14 viewport
Evidence: `docs/evidence/` (screenshots) and the Playwright HTML report (`npx playwright show-report`, with traces).

| ID | Title | Severity | Priority | Platform | Status | Automated check |
|---|---|---|---|---|---|---|
| BUG-01 | Report reason "Lainnya" accepts only spaces or line breaks | Medium | P2 | Desktop + Mobile | Open | RPT-06 (`test.fail`) |
| BUG-02 | "Batal" on a directly opened report page takes the user to a blank page | Medium | P2 | Desktop + Mobile | Open | RPT-09 (`test.fail`) |
| BUG-03 | Pressing Enter in search before the page finishes loading reloads the homepage instead of searching | Low | P3 | Desktop + Mobile | Open | Exploratory (repro script, mobile probe) |
| BUG-04 | Empty or whitespace-only comments are accepted and published | Medium | P2 | Desktop + Mobile | Open | CMT-11 (found by accident, see Incident note) |
| BUG-05 | Header logo does nothing on channel pages | Low | P3 | Desktop | Fixed (verified 11 Dec) | AG-NAV-03 (now expects pass) |
| BUG-06 | Report page for an unknown story stays blank instead of showing "not found" | Low | P3 | Desktop | Partly fixed 11 Dec: message shown, status still 200 | AG-404-03 (Task C) |
| OBS-01 | Guest can type a whole comment and only learns about login after pressing send | Low (UX) | P3 | Desktop + Mobile | Suggestion | CMT-04 |
| OBS-02 | Whitespace-only search keyword is not trimmed | Low | P3 | Desktop + Mobile | Suggestion | SRC-05 |
| BUG-07 | Rapid like taps on mobile leave the story liked while the button shows unliked | Low | P3 | Mobile | Open (seen once) | ART-12 (probe) |
| OBS-05 | Rapid like/unlike clicks send duplicate mutations | Low | P3 | Desktop | Suggestion | ART-12 (manual) |
| OBS-04 | Deleted comments stay in the counter and as named "Komentar dihapus" placeholders | Low | P3 | Desktop + Mobile | Suggestion | - |
| OBS-06 | Empty search keyword navigates to bare `/search`, a 404 page (found 11 Dec) | Low | P3 | Desktop | Suggestion | AG-SRCH-04 |
| OBS-03 | Default headless user agent is served markup without `data-qa-id` | Info (test infra) | - | All | Workaround in config | - |
| OBS-API-01 | GraphQLZero returns an object of nulls for a non-existent id instead of `null` | Info | - | API | Documented | GQL-N07 |

---

## BUG-01: Report reason "Lainnya" accepts a reason made only of spaces or line breaks

**Severity:** Medium. Users can send meaningless reports, which adds noise to the moderation queue and undermines the required-reason rule.

**Steps to reproduce**
1. Open any article, for example `https://kumparan.com/kumparannews/ingin-perang-ukraina-selesai-trump-minta-putin-stop-agresi-ke-eropa-28eaA8TmQbO`.
2. Click **Laporkan tulisan** in the article footer.
3. Select **Lainnya**.
4. Type only spaces (`"     "`) or press Enter twice in **Tulis alasan anda...**.

**Actual:** The **Laporkan** button becomes enabled.
**Expected:** Whitespace-only input counts as empty. **Laporkan** stays disabled, same as when the field is empty (an empty field correctly disables it, see RPT-04).

**Evidence:** `docs/evidence/BUG-01-whitespace-reason.png`. Automated: `tests/web/specs/report.spec.ts` › RPT-06 (marked `test.fail`; it will report "unexpected pass" once fixed).
**Note:** The report was not submitted. Every GraphQL mutation is aborted by the test guard.

---

## BUG-02: "Batal" on a directly opened report page takes the user to a blank page

**Severity:** Medium. The user leaves kumparan entirely and lands on an empty tab. Entry points that open a fresh tab are common: a link shared in chat, "open in new tab", or a push or email link.

**Steps to reproduce**
1. Open a new browser tab.
2. Paste a report URL directly, for example `https://kumparan.com/report/story/ingin-perang-ukraina-selesai-trump-minta-putin-stop-agresi-ke-eropa-28eaA8TmQbO`.
3. Click **Batal**.

**Actual:** The browser navigates to `about:blank`. Cancel appears to call `history.back()` without checking the history length.
**Expected:** The user returns to the reported article, or to the homepage when there is no previous kumparan page.

**Evidence:** `docs/evidence/BUG-02-cancel-blank.png`. Automated: RPT-09 (`test.fail`). When the page is opened from the article, cancel works correctly (RPT-08).

---

## BUG-03: Pressing Enter in search before the page finishes loading reloads the homepage

**Severity:** Low. It affects users on slow connections who start typing immediately.

**Steps to reproduce**
1. Throttle the network (DevTools → Slow 4G), or start typing as soon as the header appears.
2. On `https://kumparan.com`, type `indonesia` in **Cari di sini...** and press Enter before the page finishes loading.

**Actual:** The page reloads to `https://kumparan.com/?desktop-search=indonesia` (native form GET) and no results are shown.
**Expected:** The user lands on `/search/indonesia`, or the input stays inactive until it can handle the query.

**Evidence:** `docs/evidence/BUG-03-search-prehydration.png`. First seen when an automated test typed before hydration finished. Reproduced on purpose by `scripts/repro-bug-03.mjs`.
**Mobile variant (29 Nov):** on `m.kumparan.com/search` the same early Enter is ignored: the page stays on `/search` with no results and the keyword has to be submitted again (`scripts/probe-mobile-guest.mjs`).
**Root-cause hint:** the search `<form>` has no `action` or `method`, so before React attaches its submit handler the browser performs a default GET to the current URL.

---

## BUG-04: Empty or whitespace-only comments are accepted and published

**Severity:** Medium. Blank comments pollute discussions, inflate the comment counter shown on every article, and look like spam under a real user's name.

**Steps to reproduce** (logged-in user)
1. Open any article and click the comment button.
2. Leave **Tulis komentar...** empty, or type only spaces.
3. Click send.

**Actual:** The send button is enabled even with an empty editor. The comment is published as an empty entry and the article comment counter goes up.
**Expected:** Send stays disabled, or the user sees a validation message, when the trimmed text is empty. The server also rejects blank content.

**Evidence:** `docs/evidence/BUG-04-blank-comments-posted.png`, captured before cleanup.

### Incident note (how BUG-04 was found)
This breaks the brief's "do not submit comments" rule, so it is reported openly. On 28 Nov 2026 a manual exploration script, not the automated suite, clicked send while logged in. The script assumed the network guard would abort the write, but that guard only matched requests containing the GraphQL keyword `mutation`, and kumparan's comment write does not match that shape. Three comments were published on one article under the tester's account (one test text, two blank).
- Cleanup: all three were deleted from the account within about 20 minutes. Their content is gone, but kumparan keeps "Komentar dihapus" placeholders and the counter (OBS-04), which only kumparan can remove.
- Prevention: the automated guard is now deny-by-default. Every non-GET request to a kumparan host is aborted unless it is a read-only GraphQL query, and service workers are blocked so no request bypasses `page.route`. No write-path probing is done outside the guarded fixture.
- The automated suite never clicked comment send or report submit while logged in (CMT-10 and RPT-10 stop before submitting; CMT-03 runs as a guest and is redirected before any write).

## BUG-05: Header logo does nothing on channel pages

**Severity:** Low. Readers can still reach the homepage through the home icon, but the logo is the usual way back.
**Found by:** Playwright agent (Task C, AG-NAV-03), confirmed manually on 29 Nov 2026.

**Steps to reproduce**
1. Open `https://kumparan.com/channel/tekno` as a guest and wait for the page to load.
2. Click the **kumparan** logo at the top left.

**Actual:** Nothing changes; the URL stays on `/channel/tekno`. Repeated clicks behave the same. Reproduced on every channel tried (News, Tekno, Bisnis, and the other header channels).
**Expected:** The user lands on the homepage `https://kumparan.com/`, as happens from `/trending`, `/search` and article pages.

**Evidence:** Jam recording https://jam.dev/c/0116a0be-dc37-4eea-90ea-cb1f01a3a5d1 (from about 3:45: ~30 logo clicks on `/channel/tekno`, then `/channel/bisnis`, each leaving the URL unchanged; the same logo on `/trending` and `/search` goes to `/`).

**Retest 11 Dec 2026 (after kumparan's redesign): Fixed.** On `/channel/tekno` the logo now opens `https://kumparan.com/`. AG-NAV-03 was switched from `test.fail` to a normal pass expectation and passes on agent-desktop.

---

## BUG-06: Report page for an unknown story stays blank instead of showing "not found"

**Severity:** Low. Only reachable through a broken or edited link.
**Found by:** Playwright agent (Task C, AG-404-03), confirmed manually on 29 Nov 2026.

**Steps to reproduce**
1. Open `https://kumparan.com/report/story/null` (or any story id that does not exist, e.g. `/report/story/test`).
2. Wait 15 seconds.

**Actual:** The page stays empty (loading state) indefinitely and the HTTP status is 200.
**Expected:** The not-found page ("Maaf, halaman tidak ditemukan") with status 404, as shown for an unknown article URL.

**Evidence:** Jam recording https://jam.dev/c/0116a0be-dc37-4eea-90ea-cb1f01a3a5d1 (from about 4:57).

**Retest 11 Dec 2026 (after kumparan's redesign): Partly fixed.** `/report/story/tidak-ada` now shows "Maaf, halaman tidak ditemukan" instead of an endless loading state, but the response status is still **200** (an unknown article or `/kumparannews/response/<unknown>` correctly returns 404). Remaining issue: the wrong status lets crawlers and monitoring treat the page as valid. AG-404-03 pins the current behaviour (200, no report form).

---

## BUG-07: Rapid like taps on mobile leave the story liked while the button shows unliked

**Severity:** Low. The reader sees the opposite of the saved state and the like count is off by one.
**Found in:** ART-12 on m.kumparan.com (Pixel 7, logged in), 29 Nov 2026, `scripts/probe-mobile-session.mjs`.

**Steps to reproduce**
1. Log in on m.kumparan.com and open an article you have not liked.
2. Tap the like button 4 times as fast as possible.
3. Note the button state, then reload the page.

**Actual:** 4 requests went out (CreateLike, Unlike, CreateLike, Unlike) and the button ended unliked, matching 4 taps. After reload the story was liked and the count had gone from 0 to 1, so the server applied the requests in a different order than they were sent.
**Expected:** after reload the state matches what the button showed (unliked, count 0).

**Evidence:** probe output above (article `/kumparannews/satgas-prr-akselerasi-...-28fUDv5Y9wb`); the like was reverted afterwards.
**Note:** seen once. The probe ends with the logout test, which ends the session, so it was not repeated. On desktop the same rapid clicking ended consistent (OBS-05), which points to request ordering rather than a fixed defect. Suggested fix is the same as OBS-05: ignore taps while a like request is in flight.

---

## OBS-05: Rapid like/unlike clicks send duplicate mutations

**Found in:** ART-12, manual check on 29 Nov 2026 (logged-in, desktop).

**Steps:** On an article, click like/unlike about 4 times within one second.

**Observed:** 4 clicks sent 6 requests, including `Unlike` twice in a row and `CreateLike` twice in a row. The final server state matched the last click (`IsCurrentUserLike` = true after a final like), so there is no visible inconsistency. However, the button does not debounce or wait for the previous request, so heavy clicking produces extra writes and out-of-order requests.
**Suggestion:** disable the button while a like request is in flight, or debounce it.

**Evidence:** https://jam.dev/c/667c5e05-2734-4176-b415-7055ccdf7324 (3:40 to 4:02, network: CreateLike/Unlike sequence).

---

## OBS-04: Deleted comments still count and show the author's name
After a user deletes their own comment, the list shows "Komentar dihapus" under the author's name and the article counter still includes it. **Suggestion:** exclude deleted comments from the counter, and consider hiding placeholders that have no replies.

## OBS-01: Guest learns about the login requirement only after writing a comment
A guest can focus the comment box and type a complete comment. Only after pressing send is the guest redirected to `/login`, and the typed text is lost. **Suggestion:** show a "Masuk untuk berkomentar" prompt on focus, or keep the draft through login.

## OBS-02: Whitespace-only search keyword is not trimmed
Searching `"   "` navigates to `/search/%20%20%20`. **Suggestion:** trim the keyword and ignore empty searches. (Retest 11 Dec: an empty keyword itself now leads to a 404, see OBS-06.)

## OBS-06: Empty search keyword opens a 404 page

**Severity:** Low (UX). **Platform:** Desktop (kumparan.com), seen after the December 2026 redesign. **Found by:** AG-SRCH-04 while updating the suite on 11 Dec 2026.

**Steps to reproduce**
1. Open `https://kumparan.com/` as a guest and wait for the page to load.
2. Click the search icon in the header.
3. Leave the search box empty and press **Enter**.

**Actual:** The browser navigates to `https://kumparan.com/search`, which shows the not-found page "Maaf, halaman tidak ditemukan" (`/search` answers 404).
**Expected:** Nothing happens (the overlay stays open), or a search landing page with popular keywords is shown. Before the redesign an empty keyword stayed on a working `/search` page.

**Evidence:** Automated: AG-SRCH-04 (`tests/agent/search.spec.ts`) pins the current behaviour. Direct check: `curl -s -o /dev/null -w "%{http_code}" https://kumparan.com/search` returns 404.
**Suggestion:** ignore Enter while the keyword is empty or whitespace-only, and trim the keyword before navigating (also covers OBS-02).

## OBS-03: Headless default user agent receives different markup (automation note)
Playwright's default `HeadlessChrome` user agent receives a page without any `data-qa-id` attributes. Device descriptors (`Desktop Chrome`, `Pixel 7`, `iPhone 14`) carry a regular UA and receive the normal markup. All projects in `playwright.config.ts` spread a descriptor for this reason. This is not a product defect, but a CI job that runs with a custom UA would lose every locator.

## OBS-API-01: Non-existent id returns an object with null fields
`query { user(id: 99999) { id name } }` returns `{"data":{"user":{"id":null,"name":null}}}` instead of `{"data":{"user":null}}`. Clients cannot rely on `user === null` to detect "not found". Documented in GQL-N07.
Also observed: variable errors return HTTP 200 while parse and validation errors return HTTP 400. Both are accepted by the GraphQL-over-HTTP spec for `application/json`, and the tests assert the current behaviour exactly.

---

## Not a defect (verified)
- Login inputs are not inside a `<form>`, so typing credentials and pressing Enter before load does not leak them into the URL (AUTH-17).
- The search payload `<img src=x onerror=alert(1)>` is URL-encoded and rendered as text. No script ran (SRC-03).
- A guest pressing like or comment send is redirected to login, and no write request is sent (ART-04, CMT-03).
- Pressing like again after going Back from the login page redirects to login again. The agent reported a missing redirect (AG-LIKE-02), but a manual check redirected 4 out of 4 times (https://jam.dev/c/0116a0be-dc37-4eea-90ea-cb1f01a3a5d1, 0:28 to 1:55). The behaviour only appears in automation on the history-restored page, so AG-LIKE-02 is parked with `test.fixme`.
