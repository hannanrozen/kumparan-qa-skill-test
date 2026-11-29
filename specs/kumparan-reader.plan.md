# kumparan.com Reader Functions (Guest) Test Plan

## Application Overview

Guest-only plan for kumparan.com core reader functions, explored live on 2026-11-28 (app version 1.137.2). Locators: getByTestId (data-qa-id) first, then role/label/text. Safety rules: never submit comment or report, never log in or touch Cloudflare Turnstile. Article under test is discovered at runtime: open '/', read href of the first getByTestId('headline-card') link (do not click the card, a click did not navigate in exploration). Observed article: /kumparannews/perkara-siswi-smp-di-mojokerto-diperkosa-pacar-dan-4-rekannya-diambil-alih-polda-jatim-28ezvUo49Wv (slug id 28ezvUo49Wv). Derived routes: comments = /<publisher>/response/<slug>, report = /report/story/<slug>. Mobile (Pixel 7) redirects kumparan.com to m.kumparan.com and uses getByTestId('main-content') instead of 'main-section'. Findings: (1) login submit btn-save stays disabled even with a valid email and password format (Turnstile pending); (2) guest Like redirects to /login; (3) guest can open the report form and the comment editor (no auth gate), and btn-send-comment is enabled for guests; (4) the WhatsApp icon in share-wrapper sits in a div whose data-clipboard-text is the bare homepage, but click opens api.whatsapp.com with title + short URL; (5) data-qa-id btn-report is used by both the article link 'Laporkan tulisan' and the form submit 'Laporkan' (scope by page); (6) the 'eye' testid is an IMG, password type toggles to text; (7) missing data-qa-id: the 'Bagikan' button in the mobile Instagram stories modal, the hidden input beside btn-save, and the search results 'Hasil Pencarian' heading uses page-title only; (8) mobile sidebar elements (anchor-login-wrapper, close-sidebar) are always 'visible' to Playwright, so assert open state via bounding box / toBeInViewport, not toBeVisible.

## Test Scenarios

### 1. Login page validation (no submit)

**Seed:** `tests/agent/seed.spec.ts`

#### 1.1. AG-LOGIN-01 Login page renders all elements

**File:** `tests/agent/login.spec.ts`

**Steps:**
  1. Go to /login
    - expect: URL is /login
    - expect: getByTestId('input-email') visible, placeholder 'Email'
    - expect: getByTestId('input-password') visible, type=password, placeholder 'Password'
    - expect: getByTestId('btn-save') visible with text 'Masuk' and disabled
    - expect: btn-login-fb, btn-login-google, btn-login-phone visible
    - expect: btn-forgot-password text 'Lupa Password'; btn-register text 'Daftar Sekarang!'
    - expect: text 'Login dulu biar bisa komen' visible

#### 1.2. AG-LOGIN-02 Invalid email format shows error and keeps Masuk disabled

**File:** `tests/agent/login.spec.ts`

**Steps:**
  1. Fill input-email 'bukan-email', fill input-password 'abc', blur email
    - expect: text 'Harus diisi dengan format email' visible
    - expect: btn-save disabled

#### 1.3. AG-LOGIN-03 Empty fields keep Masuk disabled (boundary)

**File:** `tests/agent/login.spec.ts`

**Steps:**
  1. Fill valid-format email and password, then clear the email
    - expect: btn-save disabled
    - expect: input-email value is ''
  2. Leave both fields empty
    - expect: btn-save disabled

#### 1.4. AG-LOGIN-04 Valid-format credentials do not enable submit without Turnstile (do NOT click)

**File:** `tests/agent/login.spec.ts`

**Steps:**
  1. Fill user@example.com / Password123 (fake data)
    - expect: btn-save remains disabled (Turnstile not passed)
    - expect: URL still /login
    - expect: Never click btn-save, never interact with the Turnstile widget

#### 1.5. AG-LOGIN-05 Password visibility toggle

**File:** `tests/agent/login.spec.ts`

**Steps:**
  1. Fill input-password 'Secret123', click getByTestId('eye')
    - expect: input-password type attribute is 'text'
    - expect: value is 'Secret123'
  2. Click eye again
    - expect: type returns to 'password'

#### 1.6. AG-LOGIN-06 Secondary links navigate (guest authorization of login entry points)

**File:** `tests/agent/login.spec.ts`

**Steps:**
  1. From '/', click hd-login; repeat with create-story; repeat with hd-notification
    - expect: each ends at URL /login
  2. On /login click btn-register and btn-forgot-password (go back between)
    - expect: URL changes away from /login to a register / forgot-password route (record the exact route)

### 2. Article view

**Seed:** `tests/agent/seed.spec.ts`

#### 2.1. AG-ART-01 Article renders core content (happy path)

**File:** `tests/agent/article.spec.ts`

**Steps:**
  1. Open '/', read href of first headline-card link, goto it
    - expect: Page title ends with '| kumparan.com'
    - expect: getByTestId('story-title') h1 visible and equals the headline text
    - expect: author-name, publish-date (time element), reading-time ('waktu baca') visible
    - expect: article-main visible with at least 1 story-paragraph
    - expect: tag-topic count >= 1
    - expect: btn-like, btn-comment, share-wrapper, btn-report visible
    - expect: breadcrumb home-breadcrumb text 'Beranda' and channel-name visible

#### 2.2. AG-ART-02 Breadcrumb and channel navigation

**File:** `tests/agent/article.spec.ts`

**Steps:**
  1. Click home-breadcrumb
    - expect: URL is https://kumparan.com/
  2. Go back, click channel-name
    - expect: URL starts with /channel/
    - expect: h1 matches channel name

#### 2.3. AG-ART-03 Tag topic link

**File:** `tests/agent/article.spec.ts`

**Steps:**
  1. Click first tag-topic
    - expect: URL contains /topic/
    - expect: page shows the tag label text

#### 2.4. AG-ART-04 Counters are non-negative integers (boundary)

**File:** `tests/agent/article.spec.ts`

**Steps:**
  1. Read text of btn-like and btn-comment
    - expect: both match /^\d+$/ (observed '0')

### 3. Like (guest)

**Seed:** `tests/agent/seed.spec.ts`

#### 3.1. AG-LIKE-01 Guest like redirects to login (authorization)

**File:** `tests/agent/like.spec.ts`

**Steps:**
  1. Open an article, note btn-like count text, click btn-like
    - expect: URL becomes /login
    - expect: getByTestId('input-email') visible
    - expect: No like was recorded: reopening the article shows the same count

#### 3.2. AG-LIKE-02 Repeat guest like does not change count (negative)

**File:** `tests/agent/like.spec.ts`

**Steps:**
  1. Click btn-like, go back, click btn-like again
    - expect: URL /login both times
    - expect: count text unchanged

### 4. Share (copy link, WhatsApp)

**Seed:** `tests/agent/seed.spec.ts`

#### 4.1. AG-SHARE-01 Copy link copies short URL with UTM and shows toast

**File:** `tests/agent/share.spec.ts`

**Steps:**
  1. Grant clipboard-read/write; open article; click getByTestId('copy-circle')
    - expect: text 'URL berhasil disalin' visible
    - expect: clipboard matches https://kumparan.com/<publisher>/<id>?utm_source=Desktop&utm_medium=copy-to-clipboard&shareID=...
    - expect: clipboard does NOT contain the long slug
    - expect: URL unchanged

#### 4.2. AG-SHARE-02 WhatsApp share opens wa link with title and short URL

**File:** `tests/agent/share.spec.ts`

**Steps:**
  1. Wait for popup event; click getByTestId('sosmed-whatsapp-white')
    - expect: popup URL starts with https://api.whatsapp.com/send?text=
    - expect: decoded text contains the article title (story-title text)
    - expect: decoded text contains https://kumparan.com/<publisher>/<id>
    - expect: original page URL unchanged

#### 4.3. AG-SHARE-03 Copy link twice yields a new shareID but same base (boundary)

**File:** `tests/agent/share.spec.ts`

**Steps:**
  1. Click copy-circle, read clipboard, reload, click again, read clipboard
    - expect: both values share the same prefix before '?shareID=' and both are valid URLs

#### 4.4. AG-SHARE-04 Share works without login (guest authorization)

**File:** `tests/agent/share.spec.ts`

**Steps:**
  1. Click copy-circle and WhatsApp as guest
    - expect: no redirect to /login

### 5. Comment page

**Seed:** `tests/agent/seed.spec.ts`

#### 5.1. AG-CMT-01 Comment button opens comment page

**File:** `tests/agent/comment.spec.ts`

**Steps:**
  1. On article click btn-comment
    - expect: URL is /<publisher>/response/<slug>
    - expect: comment-section visible
    - expect: h2 title text matches /^\d+ Komentar$/
    - expect: selected-commented-card shows the article title
    - expect: comment-input-card, input-comment, btn-send-comment visible

#### 5.2. AG-CMT-02 Empty state

**File:** `tests/agent/comment.spec.ts`

**Steps:**
  1. Open comment page of an article with 0 comments (the observed one; skip if now has comments)
    - expect: getByTestId('no-comment') shows 'Belum ada komentar'
    - expect: heading shows '0 Komentar'

#### 5.3. AG-CMT-03 Comment count on article equals header on comment page

**File:** `tests/agent/comment.spec.ts`

**Steps:**
  1. Read btn-comment text, open comment page
    - expect: heading number equals btn-comment number

#### 5.4. AG-CMT-04 Guest authorization on comment editor (observation only, NEVER send)

**File:** `tests/agent/comment.spec.ts`

**Steps:**
  1. Click input-comment and type 'tes' (do not click btn-send-comment)
    - expect: URL stays on the response page, no login dialog
    - expect: Record whether btn-send-comment is enabled (observed enabled for guest) and flag as a possible gap vs. expected login gate
    - expect: No GraphQL mutation is sent (the fixture aborts them)

#### 5.5. AG-CMT-05 Back to article from comment page

**File:** `tests/agent/comment.spec.ts`

**Steps:**
  1. Click the selected-commented-card title
    - expect: URL is the article slug without /response

### 6. Report article form (no submit)

**Seed:** `tests/agent/seed.spec.ts`

#### 6.1. AG-RPT-01 Report link opens form with initial state

**File:** `tests/agent/report-article.spec.ts`

**Steps:**
  1. On article click the 'Laporkan tulisan' link (getByRole link, since testid btn-report is shared with the submit button)
    - expect: URL is /report/story/<slug>
    - expect: news-item shows article title
    - expect: 6 options radio-btn-option-report-0..5 with texts: Spam, Komersial, atau Iklan / Memiliki unsur pornografi / Membahayakan atau menjurus tindakan berbahaya / Mengandung konten kekerasan / Menyinggung SARA / Lainnya
    - expect: btn-report ('Laporkan') disabled, btn-cancel ('Batal') enabled
    - expect: no reason textarea visible

#### 6.2. AG-RPT-02 Selecting a predefined reason enables Laporkan

**File:** `tests/agent/report-article.spec.ts`

**Steps:**
  1. Click radio-btn-option-report-0
    - expect: btn-report enabled
    - expect: input-report textarea not present
  2. Select each option 1..4 in turn
    - expect: btn-report stays enabled
  3. Do NOT click btn-report
    - expect: URL stays /report/story/...

#### 6.3. AG-RPT-03 Lainnya shows required reason textarea

**File:** `tests/agent/report-article.spec.ts`

**Steps:**
  1. Click radio-btn-option-report-5
    - expect: getByTestId('input-report') textarea visible, placeholder 'Tulis alasan anda...'
    - expect: counter text '0/80' visible
    - expect: btn-report disabled while textarea empty

#### 6.4. AG-RPT-04 Lainnya 80-char boundary

**File:** `tests/agent/report-article.spec.ts`

**Steps:**
  1. Select Lainnya; fill 79 'a'
    - expect: value length 79
    - expect: btn-report enabled
  2. Fill 80 'a'
    - expect: value length 80
    - expect: counter '80/80'
    - expect: btn-report enabled
  3. Fill 81 'a'
    - expect: value length stays 80 (maxlength=80 truncates)
    - expect: counter '80/80'
  4. Clear textarea
    - expect: btn-report disabled again
    - expect: counter '0/80'

#### 6.5. AG-RPT-05 Lainnya with whitespace only (negative, explore)

**File:** `tests/agent/report-article.spec.ts`

**Steps:**
  1. Select Lainnya, fill 5 spaces
    - expect: Assert and record whether btn-report is enabled (not verified in exploration; if enabled raise as a validation defect)

#### 6.6. AG-RPT-06 Cancel returns without reporting

**File:** `tests/agent/report-article.spec.ts`

**Steps:**
  1. Select an option, click btn-cancel
    - expect: URL leaves /report/story/... (back to article or previous page, record which)
    - expect: no success message shown

#### 6.7. AG-RPT-07 Report form is reachable as guest (authorization)

**File:** `tests/agent/report-article.spec.ts`

**Steps:**
  1. Open /report/story/<slug> directly as guest
    - expect: no redirect to /login; form visible (observed behaviour, flag if product expects login)

#### 6.8. AG-RPT-08 Switching Lainnya back to predefined clears textarea requirement

**File:** `tests/agent/report-article.spec.ts`

**Steps:**
  1. Select Lainnya, type text, select option 0
    - expect: input-report hidden
    - expect: btn-report enabled

### 7. Homepage navigation

**Seed:** `tests/agent/seed.spec.ts`

#### 7.1. AG-NAV-01 Homepage loads key sections

**File:** `tests/agent/nav.spec.ts`

**Steps:**
  1. Go to /
    - expect: title 'kumparan.com - Bicara Fakta Lewat Berita'
    - expect: hd-logo, input-search, hd-login, create-story, main-menu, homepage, headline-section, trending-section visible
    - expect: headline-card count >= 5; trending-story-item count >= 3
    - expect: app-version text matches /Version \d/

#### 7.2. AG-NAV-02 Channel menu navigation

**File:** `tests/agent/nav.spec.ts`

**Steps:**
  1. In main-menu click link 'Tekno'
    - expect: URL /channel/tekno
    - expect: h1 'Tekno'
  2. Repeat for News, Bisnis, Otomotif, Entertainment, Woman, Bola & Sports, Food & Travel, Mom, Bolanita
    - expect: URL /channel/<slug> for each (news, bisnis, otomotif, entertainment, woman, bola-sports, food-travel, mom, bolanita)

#### 7.3. AG-NAV-03 Logo returns home

**File:** `tests/agent/nav.spec.ts`

**Steps:**
  1. Go to /channel/tekno, click first hd-logo
    - expect: URL is https://kumparan.com/

#### 7.4. AG-NAV-04 Theme toggle switches dark/light

**File:** `tests/agent/nav.spec.ts`

**Steps:**
  1. Click hd-theme
    - expect: body background changes from rgb(238, 238, 238) to rgb(24, 24, 24)
    - expect: icon inside hd-theme changes from 'moon' to 'sun'
  2. Click again
    - expect: background returns to rgb(238, 238, 238)

#### 7.5. AG-NAV-05 Secondary menu items

**File:** `tests/agent/nav.spec.ts`

**Steps:**
  1. Click category-compartment-Video Story; Kabar Daerah; Polling; Zodiak; Breaking News (via more-vertical if collapsed)
    - expect: URLs /video-story, /kabar-daerah, /topic/polling-kumparan, /topic/zodiak, /breakingnews

#### 7.6. AG-NAV-06 Headline card opens article

**File:** `tests/agent/nav.spec.ts`

**Steps:**
  1. Click the title link inside first headline-card (not the card container)
    - expect: URL matches /<publisher>/<slug>-<id>
    - expect: story-title equals clicked title

#### 7.7. AG-NAV-07 Carousel controls

**File:** `tests/agent/nav.spec.ts`

**Steps:**
  1. Click carousel-right-control then carousel-left-control
    - expect: a different headline-card becomes in viewport after next, original returns after prev

#### 7.8. AG-NAV-08 Footer links

**File:** `tests/agent/nav.spec.ts`

**Steps:**
  1. Check links 'Tentang Kami' and 'Pedoman Media Siber'
    - expect: href starts with https://showcase.kumparan.com/ (assert href only, do not follow external)

### 8. Search

**Seed:** `tests/agent/seed.spec.ts`

#### 8.1. AG-SRCH-01 Search by keyword (happy path)

**File:** `tests/agent/search.spec.ts`

**Steps:**
  1. Fill input-search 'prabowo', press Enter
    - expect: URL /search/prabowo
    - expect: page-title 'Hasil Pencarian'
    - expect: tabs tab-story, tab-video-story, tab-kumparan_plus, tab-topic, tab-user, tab-publisher visible
    - expect: story-result-card count >= 1
    - expect: relevant-active and newest-non-active visible

#### 8.2. AG-SRCH-02 Switch sort to Terbaru

**File:** `tests/agent/search.spec.ts`

**Steps:**
  1. Click label-newest-non-active
    - expect: newest becomes active (testid newest-active appears) and results still >= 1

#### 8.3. AG-SRCH-03 No results

**File:** `tests/agent/search.spec.ts`

**Steps:**
  1. Search 'zzqxjkwv9876qq'
    - expect: URL /search/zzqxjkwv9876qq
    - expect: text 'Story tidak ditemukan' and 'Sudah benarkah story yang dicari?' visible
    - expect: story-result-card count 0

#### 8.4. AG-SRCH-04 Empty query (boundary)

**File:** `tests/agent/search.spec.ts`

**Steps:**
  1. Press Enter in empty input-search
    - expect: URL is /search (observed), no error page

#### 8.5. AG-SRCH-05 Special characters and long input (negative)

**File:** `tests/agent/search.spec.ts`

**Steps:**
  1. Search '<script>alert(1)</script>' then a 300-char string
    - expect: no dialog raised, page stays rendered, URL starts /search/
    - expect: no raw script text executed; no 500 page

#### 8.6. AG-SRCH-06 Result opens article

**File:** `tests/agent/search.spec.ts`

**Steps:**
  1. Search 'prabowo', click first story-result-card title
    - expect: URL is an article page and story-title visible

#### 8.7. AG-SRCH-07 Other result tabs

**File:** `tests/agent/search.spec.ts`

**Steps:**
  1. Click tab-topic, tab-user, tab-publisher in turn
    - expect: each tab is selected and URL or content updates (record URL pattern)

### 9. 404 page

**Seed:** `tests/agent/seed.spec.ts`

#### 9.1. AG-404-01 Unknown route shows not-found page

**File:** `tests/agent/notfound.spec.ts`

**Steps:**
  1. goto('/halaman-yang-tidak-ada-xyz123') and capture response
    - expect: response status 404
    - expect: getByTestId('not-found-page') visible
    - expect: text 'Maaf, halaman tidak ditemukan' and 'Tapi tenang, masih banyak konten menarik lainnya' visible
    - expect: back-to-home visible with text 'Lihat konten lain'

#### 9.2. AG-404-02 Back-to-home CTA

**File:** `tests/agent/notfound.spec.ts`

**Steps:**
  1. On 404 click back-to-home
    - expect: URL https://kumparan.com/
    - expect: headline-section visible

#### 9.3. AG-404-03 Invalid article slug and invalid report/response routes

**File:** `tests/agent/notfound.spec.ts`

**Steps:**
  1. goto /kumparannews/slug-tidak-ada-0000000000, /report/story/tidak-ada, /kumparannews/response/tidak-ada
    - expect: Record status and whether not-found-page appears for each; none should show an unhandled error or blank page

#### 9.4. AG-404-04 Header stays usable on 404

**File:** `tests/agent/notfound.spec.ts`

**Steps:**
  1. On 404 page search 'prabowo' via input-search
    - expect: URL /search/prabowo with results

### 10. Mobile (agent-mobile, Pixel 7, m.kumparan.com)

**Seed:** `tests/agent/seed.spec.ts`

#### 10.1. AG-MOB-01 Mobile redirect and container

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. goto '/'
    - expect: URL host m.kumparan.com
    - expect: getByTestId('main-content') visible (NOT main-section)
    - expect: burger-menu and hd-search visible; input-search and hd-login NOT visible in the header
    - expect: nb-top-news, nb-video-story, nb-audio-story, nb-trending and topnav links visible

#### 10.2. AG-MOB-02 Burger sidebar open/close

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. Click burger-menu
    - expect: sidebar items (anchor-login-wrapper 'Masuk', label-list-item-beranda, label-list-item-tekno, 'Berlangganan', social links, app-version) are inside the viewport (use toBeInViewport; toBeVisible is true even when closed)
  2. Click close-sidebar
    - expect: anchor-login-wrapper is outside the viewport

#### 10.3. AG-MOB-03 Burger navigation

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. Open burger, click label-list-item-tekno
    - expect: URL https://m.kumparan.com/channel/tekno
  2. Open burger, click anchor-login-wrapper (guest)
    - expect: URL https://m.kumparan.com/login, input-email visible

#### 10.4. AG-MOB-04 Mobile search page

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. Click hd-search
    - expect: URL https://m.kumparan.com/search
    - expect: input-search visible, popular-search-section visible
  2. Fill 'prabowo', Enter
    - expect: URL /search/prabowo
    - expect: tab-story ... tab-publisher visible, story-result-card >= 1
  3. Search 'zzqxjkwv9876qq'
    - expect: text 'Story tidak ditemukan' visible

#### 10.5. AG-MOB-05 Mobile article share bar elements

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. Open an article on mobile (href from carousel-slide link)
    - expect: share-wrapper contains sosmed-instagram-circle, sosmed-whatsapp-white, copy-circle, more-vertical (last)
    - expect: btn-like, btn-comment, btn-report visible
    - expect: main-content visible

#### 10.6. AG-MOB-06 Mobile copy link

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. Grant clipboard; click copy-circle
    - expect: 'URL berhasil disalin' visible
    - expect: clipboard matches https://kumparan.com/<publisher>/<id>?utm_source=Mobile&utm_medium=copy-to-clipboard&shareID=...

#### 10.7. AG-MOB-07 Mobile WhatsApp share

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. Wait popup; click sosmed-whatsapp-white
    - expect: popup URL starts with https://api.whatsapp.com/send?text= and includes the article title

#### 10.8. AG-MOB-08 Mobile Instagram share opens Stories modal

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. Click sosmed-instagram-circle
    - expect: modal title 'Bagikan ke Stories' visible
    - expect: button 'Bagikan' visible (no data-qa-id, use getByRole button)
    - expect: other share icons are blocked by the modal
  2. Click btn-close-modal
    - expect: modal gone (btn-close-modal count 0)

#### 10.9. AG-MOB-09 Mobile 'more' share sheet

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. Click last more-vertical
    - expect: modal lists Bagikan, Stories, WhatsApp, Facebook, X, Line, Salin, 'Laporkan Tulisan'
    - expect: URL unchanged
    - expect: clicking 'Laporkan Tulisan' should lead to /report/story/<slug> (verify)

#### 10.10. AG-MOB-10 Mobile guest like, comment, report

**File:** `tests/agent/mobile.spec.ts`

**Steps:**
  1. Click btn-like
    - expect: URL https://m.kumparan.com/login
  2. Open article, click btn-comment, then open report link
    - expect: comment page /response/ shows input-comment
    - expect: report page shows 6 radios and btn-report disabled; Lainnya textarea limit 80 same as desktop (do not submit)
