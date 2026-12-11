"""Builds docs/test-cases.xlsx (test cases, execution results, exploratory charters, risk matrix).

Run: python3 scripts/build_test_cases.py
Single source of truth for the test case sheet; the automated specs reference the same IDs.
"""
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

OUT = Path(__file__).resolve().parent.parent / "docs" / "test-cases.xlsx"

PASS, FAIL, NR, NA, BLK = "Pass", "Fail", "Not Run", "N/A", "Blocked"

# (id, module, title, type, platform, priority, precondition, test data, steps, expected,
#  automation, desktop, mobile, notes)
TC = [
    # ---------------- Authentication ----------------
    ("AUTH-01", "Authentication", "Login page shows every sign-in option", "Positive / UI", "Both", "P2",
     "Guest, any browser", "-",
     "1. Open /login",
     "Email, Password (masked), Masuk, Lupa Password, Daftar Sekarang, Facebook, Google and Nomor Handphone are visible",
     "Auto: login.spec.ts", PASS, PASS, ""),
    ("AUTH-02", "Authentication", "Masuk is disabled while the form is empty", "Negative", "Both", "P1",
     "Guest on /login", "Email = '', Password = ''",
     "1. Open /login\n2. Leave both fields empty",
     "Masuk button is disabled; no request is sent",
     "Auto: login.spec.ts", PASS, PASS, ""),
    ("AUTH-03", "Authentication", "Empty email shows a required-field message", "Negative / Data validation", "Both", "P1",
     "Guest on /login", "Email = '', Password = 'ValidPass123'",
     "1. Fill password only\n2. Move focus out of the form",
     "'Tidak boleh kosong' is shown under Email; Masuk stays disabled",
     "Auto: login.spec.ts", PASS, PASS, ""),
    ("AUTH-04", "Authentication", "Invalid email format is rejected with a clear message", "Negative / Data validation", "Both", "P1",
     "Guest on /login", "notanemail | user@ | @domain.com | user@domain",
     "1. Enter each invalid email with a valid password\n2. Blur the field",
     "'Format email salah' is shown for every value; Masuk stays disabled",
     "Auto: login.spec.ts", PASS, PASS, ""),
    ("AUTH-05", "Authentication", "Password length boundary 7 / 8", "Boundary", "Both", "P2",
     "Guest on /login", "7 chars, 8 chars",
     "1. Enter a valid email and a 7-char password\n2. Change to 8 chars",
     "7 chars: 'Minimal 8 karakter' shown. 8 chars: message disappears",
     "Auto: login.spec.ts", PASS, PASS, ""),
    ("AUTH-06", "Authentication", "Password visibility toggle", "Positive / UI", "Both", "P3",
     "Guest on /login", "SecretPass1",
     "1. Type a password\n2. Click the eye icon twice",
     "Field switches password → text → password; value unchanged; icon switches eye-off (hidden) ↔ eye (shown)",
     "Auto: login.spec.ts", PASS, PASS, ""),
    ("AUTH-07", "Authentication", "Guest reaches login from the header", "Positive", "Both", "P1",
     "Guest on homepage", "-",
     "Desktop: click 'Masuk' in header.\nMobile: open burger menu, tap 'Masuk'",
     "Login page opens with the email field visible",
     "Auto: login.spec.ts", PASS, PASS, "Navigation differs by layout, function is the same"),
    ("AUTH-08", "Authentication", "Active account can log in", "Positive", "Both", "P1",
     "Active account in accounts.json", "valid.email / valid.password",
     "1. Open /login\n2. Enter valid credentials\n3. Complete Turnstile if shown\n4. Click Masuk",
     "User is redirected away from /login; header no longer shows 'Masuk'; profile is accessible",
     "Manual (tester's Chrome) + scripts/import-session.mjs", PASS, PASS, "Turnstile is invisible in a normal browser and rejects automated ones, so the session is imported from the tester's Chrome and verified on desktop + mobile"),
    ("AUTH-09", "Authentication", "Wrong password is rejected with a clear message", "Negative", "Both", "P1",
     "Active account", "valid.email + invalid.wrongPassword",
     "1. Enter registered email and wrong password\n2. Complete Turnstile\n3. Click Masuk",
     "Login fails, user stays on /login, a clear error message explains the credentials are wrong; password field not cleared silently",
     "Manual (Turnstile)", PASS, PASS, 'Desktop 29 Nov: 401 + "email atau password salah. silakan coba lagi", stays on /login (jam.dev/c/667c5e05-2734-4176-b415-7055ccdf7324 0:06). Mobile 29 Nov: same 401 and message on m.kumparan.com/login (jam.dev/c/0510a39f-5dc1-4c96-98ce-fea4939127a9 0:35)'),
    ("AUTH-09B", "Authentication", "Unregistered email is rejected with a clear message", "Negative", "Both", "P1",
     "-", "invalid.unregisteredEmail + any 8+ char password",
     "1. Enter an unregistered email\n2. Complete Turnstile\n3. Click Masuk",
     "Login fails with a clear message (account not found / wrong credentials); no session is created",
     "Manual (Turnstile)", PASS, PASS, "Desktop 29 Nov: same generic message as a wrong password, so account existence is not revealed (jam.dev/c/667c5e05-2734-4176-b415-7055ccdf7324 0:34). Mobile 29 Nov: same 401 and message (jam.dev/c/0510a39f-5dc1-4c96-98ce-fea4939127a9 0:57)"),
    ("AUTH-10", "Authentication", "Session persists after reload", "State change", "Both", "P1",
     "Logged in (saved session)", "-",
     "1. Open homepage with a saved session\n2. Reload",
     "User is still logged in ('Masuk' is not shown)",
     "Auto: session.spec.ts", PASS, PASS, ""),
    ("AUTH-11", "Authentication", "Logged-in user opening /login is redirected", "Authorization / Exploratory", "Both", "P3",
     "Logged in", "-",
     "1. While logged in, open /login directly",
     "User is redirected to the homepage or sees that they are already logged in",
     "Exploratory (probe)", PASS, PASS, "Redirected to the homepage"),
    ("AUTH-12", "Authentication", "Logout returns the user to guest state", "State change", "Both", "P1",
     "Logged in", "-",
     "1. Open profile menu\n2. Click Keluar",
     "Header shows 'Masuk' again; like/comment now require login",
     "Manual + logout.spec.ts (on demand)", PASS, PASS, "Desktop 29 Nov: Keluar logs out, header shows Masuk again (jam.dev/c/667c5e05-2734-4176-b415-7055ccdf7324 2:14). Mobile 29 Nov: Keluar in the sidebar, sidebar shows Masuk again (scripts/probe-mobile-session.mjs, docs/evidence/AUTH-12-mobile-logged-out.png)"),
    ("AUTH-13", "Authentication", "Browser Back after logout does not restore the session", "Authorization / State", "Both", "P2",
     "Just logged out", "-",
     "1. Log out\n2. Press browser Back\n3. Try to like an article",
     "User remains a guest; like redirects to login",
     "Manual", PASS, PASS, "Desktop 29 Nov: after logout + Back, like sends CreateLike -> Unauthenticated and redirects to /login (jam.dev/c/667c5e05-2734-4176-b415-7055ccdf7324 4:07-4:24). Mobile 29 Nov: same, like redirects to m.kumparan.com/login (probe)"),
    ("AUTH-15", "Authentication", "'Lupa Password' opens the reset page", "Positive", "Both", "P3",
     "Guest on /login", "-", "1. Click 'Lupa Password'", "URL is /forgot-password",
     "Auto: login.spec.ts", PASS, PASS, ""),
    ("AUTH-16", "Authentication", "'Daftar Sekarang' opens registration", "Positive", "Both", "P3",
     "Guest on /login", "-", "1. Click 'Daftar Sekarang'", "URL is /register",
     "Auto: login.spec.ts", PASS, PASS, ""),
    ("AUTH-17", "Authentication", "Login form never leaks credentials in the URL", "Security / Exploratory", "Both", "P2",
     "Guest", "pre.hydration@example.com / NotARealPass1",
     "1. Open /login and type credentials before the page finishes loading\n2. Press Enter",
     "URL stays /login without query parameters",
     "Probe: scripts/probe-mobile-guest.mjs", PASS, PASS, "Inputs are not inside a <form>; Enter before hydration keeps the URL at /login on desktop and m.kumparan.com (probe 29 Nov)"),

    # ---------------- Article ----------------
    ("ART-01", "Article", "Article shows title, metadata and body", "Positive / Data validation", "Both", "P1",
     "Guest", "Live article from /kumparannews",
     "1. Open an article",
     "Title, publisher, date (dd Month yyyy), reading time ('waktu baca x menit'), at least one paragraph, reaction and comment buttons are visible",
     "Auto: article.spec.ts", PASS, PASS, ""),
    ("ART-02", "Article", "Page title and URL match the article", "Data validation", "Both", "P2",
     "Guest", "-", "1. Open an article\n2. Compare <title> and URL with the heading",
     "Document title contains the heading; URL contains the story id",
     "Auto: article.spec.ts", PASS, PASS, ""),
    ("ART-03", "Article", "Header logo returns to homepage", "Positive", "Both", "P3",
     "Guest on article", "-", "1. Click the kumparan logo", "Homepage is opened",
     "Auto: article.spec.ts", PASS, PASS, ""),
    ("ART-04", "Article", "Guest reaction is rejected and sent to login", "Authorization", "Both", "P1",
     "Guest on article", "-",
     "1. Click the reaction button\n2. Pick ❤️\n3. Go back",
     "Server answers createReaction with Unauthenticated; redirect to /login; Back shows the article",
     "Auto: article.spec.ts", PASS, PASS, ""),
    ("ART-10", "Article", "React then remove the reaction", "State change", "Both", "P1",
     "Logged in", "-",
     "1. Click the reaction button, pick ❤️\n2. Remove the reaction\n3. Reload",
     "Reaction shows as active, then inactive; after reload no reaction from this account (cleanup guaranteed)",
     "Auto: session.spec.ts", PASS, PASS, "Idempotent toggle, reverted in finally, stable with --repeat-each=3"),
    ("ART-11", "Article", "Like state persists after reload", "State change", "Both", "P2",
     "Logged in", "-",
     "1. Like an article\n2. Reload\n3. Unlike (cleanup)",
     "After reload the like is still active and the count includes it",
     "Manual + probe", PASS, PASS, "Desktop 29 Nov: like, reload, IsCurrentUserLike=true, then unlike (jam.dev/c/667c5e05-2734-4176-b415-7055ccdf7324 2:56-3:25). Mobile: icon and count kept after reload, then reverted"),
    ("ART-12", "Article", "Rapid double-click on like", "Exploratory / Boundary", "Both", "P3",
     "Logged in", "-", "1. Double-click like quickly",
     "Final state is consistent (liked or not) and the count changes by at most 1",
     "Manual (exploratory)", PASS, FAIL, "BUG-07. Mobile 29 Nov: 4 quick taps sent CreateLike/Unlike x2, UI ended unliked but after reload the story was liked (count 0 -> 1); like reverted. Desktop: final state matched the last click but sent duplicate mutations (OBS-05)"),

    # ---------------- Share ----------------
    ("SHR-01", "Share", "Copy link shows confirmation and copies the article URL", "Positive", "Both", "P2",
     "Guest on article", "-",
     "1. Click the copy-link icon",
     "Toast 'URL berhasil disalin'; clipboard holds the canonical article URL",
     "Auto: article.spec.ts", PASS, PASS, ""),
    ("SHR-02", "Share", "WhatsApp share opens a pre-filled message", "Positive", "Both", "P2",
     "Guest on article", "-",
     "1. Click the WhatsApp icon",
     "api.whatsapp.com/send opens with the article title and article URL in the text",
     "Auto: article.spec.ts", PASS, PASS, "window.open is stubbed so no external site is opened"),
    ("SHR-03", "Share", "Mobile extra share options are present", "UI / Parity", "Mobile", "P3",
     "Guest on mobile article", "-", "1. Look at the share bar",
     "Instagram, WhatsApp, copy link and 'more' (native share) icons are shown",
     "Exploratory (probe)", NA, PASS, 'N/A on desktop: the desktop share bar has only WhatsApp and copy link; Instagram and "more" exist on mobile only'),

    # ---------------- Comment ----------------
    ("CMT-01", "Comment", "Comment button opens the comment panel for the same story", "Positive", "Both", "P1",
     "Guest on article", "-", "1. Click the comment button",
     "Comment panel opens over the same article; editor and send button are visible",
     "Auto: article.spec.ts", PASS, PASS, ""),
    ("CMT-02", "Comment", "Comment counter and empty state are consistent", "Data validation", "Both", "P3",
     "Guest", "-", "1. Open the comment panel",
     "Header shows '<n> komentar'; 'Belum ada komentar' only when n = 0",
     "Auto: article.spec.ts", PASS, PASS, ""),
    ("CMT-03", "Comment", "Guest pressing send is redirected to login, nothing posted", "Authorization", "Both", "P1",
     "Guest on comment panel", "Komentar guest - tidak boleh terkirim",
     "1. Type a comment\n2. Click send",
     "Redirect to /login with 'Login dulu biar bisa komen…'; no write request is sent",
     "Auto: article.spec.ts", PASS, PASS, "Mutation guard aborts any write; none was attempted"),
    ("CMT-04", "Comment", "Guest gets a login hint before typing", "Exploratory / UX", "Both", "P3",
     "Guest on comment page", "-", "1. Focus the comment box",
     "Guest is told that login is required before writing",
     "Exploratory", FAIL, FAIL, "OBS-01: guest can type a full comment and only learns about login after pressing send"),
    ("CMT-10", "Comment", "Logged-in user can type and send becomes enabled (not sent)", "Positive", "Both", "P1",
     "Logged in", "Komentar uji otomatis - tidak dikirim",
     "1. Open comment page\n2. Type a comment\n3. Do NOT click send",
     "Text is in the editor; send button is enabled",
     "Auto: session.spec.ts", PASS, PASS, ""),
    ("CMT-11", "Comment", "Logged-in user cannot send an empty / whitespace comment", "Negative / Boundary", "Both", "P2",
     "Logged in", "'' and '   '", "1. Leave the editor empty or type spaces\n2. Observe send button",
     "Send is disabled or shows a validation message",
     "Exploratory (probe)", FAIL, FAIL, "BUG-04: send stays enabled and blank comments are published (found by accident, see incident note in bug-report.md)"),

    # ---------------- Report ----------------
    ("RPT-01", "Report", "Report link opens the report form for the article", "Positive", "Both", "P1",
     "Guest on article", "-", "1. Click 'Laporkan tulisan' in the article footer",
     "'Laporkan Konten' page for the same story opens",
     "Auto: report.spec.ts", PASS, PASS, ""),
    ("RPT-02", "Report", "All six report reasons are listed", "Data validation", "Both", "P2",
     "Report page", "6 reasons", "1. Open report page",
     "Spam/Komersial/Iklan, Pornografi, Membahayakan, Kekerasan, SARA, Lainnya",
     "Auto: report.spec.ts", PASS, PASS, ""),
    ("RPT-03", "Report", "Submit disabled until a reason is chosen", "Negative", "Both", "P1",
     "Report page", "-", "1. Observe 'Laporkan'\n2. Select a reason",
     "Disabled before selection, enabled after (not clicked)",
     "Auto: report.spec.ts", PASS, PASS, ""),
    ("RPT-04", "Report", "'Lainnya' requires a written reason", "Negative / Data validation", "Both", "P1",
     "Report page", "'Judul tidak sesuai isi'", "1. Select Lainnya\n2. Type a reason\n3. Clear it",
     "Text field appears; submit disabled when empty, enabled with text",
     "Auto: report.spec.ts", PASS, PASS, ""),
    ("RPT-05", "Report", "'Lainnya' reason capped at 80 characters", "Boundary", "Both", "P2",
     "Report page, Lainnya selected", "79 / 100 chars", "1. Type 79 chars\n2. Type 100 chars",
     "79 accepted; 100 truncated to 80; counter shows 80/80",
     "Auto: report.spec.ts", PASS, PASS, ""),
    ("RPT-06", "Report", "Blank 'Lainnya' reason (spaces / line breaks) is not accepted", "Negative / Data validation", "Both", "P2",
     "Report page, Lainnya selected", "'     ' and '\\n\\n'", "1. Enter only whitespace",
     "Submit stays disabled",
     "Auto: report.spec.ts (test.fail)", FAIL, FAIL, "BUG-01"),
    ("RPT-07", "Report", "Switching from Lainnya to a preset reason hides the text field", "State change", "Both", "P3",
     "Report page", "-", "1. Select Lainnya\n2. Select another reason",
     "Text field hidden; submit enabled",
     "Auto: report.spec.ts", PASS, PASS, ""),
    ("RPT-08", "Report", "Cancel returns to the article without reporting", "Positive", "Both", "P2",
     "Report page opened from article", "-", "1. Select a reason\n2. Click Batal",
     "User is back on the article page",
     "Auto: report.spec.ts", PASS, PASS, ""),
    ("RPT-09", "Report", "Cancel on a directly opened report page keeps the user on kumparan", "Error handling", "Both", "P2",
     "Report URL opened in a new tab", "-", "1. Open /report/story/<slug> directly\n2. Click Batal",
     "User lands on the article (or homepage) on kumparan",
     "Auto: report.spec.ts (test.fail)", FAIL, FAIL, "BUG-02"),
    ("RPT-10", "Report", "Logged-in user can complete the form up to submit (not sent)", "Positive", "Both", "P2",
     "Logged in", "-", "1. Open report page\n2. Choose a reason",
     "Submit enabled; not clicked",
     "Auto: session.spec.ts", PASS, PASS, ""),

    # ---------------- Navigation ----------------
    ("NAV-01", "Navigation", "Homepage shows logo, story cards and breaking news", "Positive", "Both", "P1",
     "Guest", "-", "1. Open homepage",
     "Logo, snap story shortcuts and story cards visible; breaking-news block present",
     "Auto: navigation.spec.ts", PASS, PASS, ""),
    ("NAV-02", "Navigation", "Opening a story card loads the article", "Positive", "Both", "P1",
     "Guest on homepage", "-", "1. Open the first story card", "Article with the same story id opens",
     "Auto: navigation.spec.ts", PASS, PASS, ""),
    ("NAV-03", "Navigation", "Channel navigation opens News", "Positive / Parity", "Both", "P2",
     "Guest", "-", "Desktop: click 'News' in the header channel row.\nMobile: burger → News",
     "News channel page opens", "Auto: navigation.spec.ts", PASS, PASS, ""),
    ("NAV-04", "Navigation", "Sidebar menu opens and closes", "Positive / UI", "Both", "P2",
     "Guest on homepage", "-", "1. Tap burger\n2. Tap close",
     "Sidebar opens with the menu, then closes", "Auto: navigation.spec.ts", PASS, PASS, "Since the Dec 2026 redesign desktop also has the burger sidebar"),
    ("NAV-05", "Navigation", "Dark mode toggle switches theme", "State change", "Both", "P3",
     "Guest", "-", "Desktop: click the moon icon twice.\nMobile: sidebar → Dark Mode, twice", "Background turns dark, then back to light",
     "Auto: navigation.spec.ts", PASS, PASS, "Mobile 29 Nov: sidebar toggle switches body to rgb(24,24,24) and back (docs/evidence/NAV-05-mobile-dark.png)"),

    # ---------------- Search ----------------
    ("SRC-01", "Search", "Keyword search lists matching stories", "Positive", "Both", "P2",
     "Guest", "'indonesia'", "1. Search keyword", "URL /search/indonesia; result tabs and at least one result card",
     "Auto: navigation.spec.ts", PASS, PASS, ""),
    ("SRC-02", "Search", "No-match search shows empty state", "Negative", "Both", "P2",
     "Guest", "'zzqqxxnotexist9981'", "1. Search keyword", "'Tidak ditemukan hasil untuk \"<keyword>\"' (recommended stories may follow)",
     "Auto: navigation.spec.ts", PASS, PASS, ""),
    ("SRC-03", "Search", "HTML/script keyword is never executed", "Security / Data validation", "Both", "P2",
     "Guest", "<img src=x onerror=alert(1)>", "1. Search the payload",
     "URL-encoded keyword; WAF block page or results page; no dialog; no injected <img>",
     "Auto: navigation.spec.ts", PASS, PASS, ""),
    ("SRC-04", "Search", "Search before the page finishes loading", "Error handling / Exploratory", "Desktop", "P3",
     "Guest, slow connection", "'indonesia'", "1. Type keyword and press Enter right after the page appears",
     "Search results page opens", "Exploratory + probe", FAIL, FAIL, "BUG-03. Desktop reloads to /?desktop-search=; mobile (probe 29 Nov) ignores Enter and stays on /search with no results"),
    ("SRC-05", "Search", "Whitespace-only keyword", "Boundary / Exploratory", "Both", "P3",
     "Guest", "'   '", "1. Search three spaces",
     "Search is ignored or keyword trimmed", "Exploratory + probe", FAIL, FAIL, "OBS-02: navigates to /search/%20%20%20. Desktop re-checked 29 Nov (jam.dev/c/667c5e05-2734-4176-b415-7055ccdf7324 5:54); mobile probe 29 Nov same result"),

    # ---------------- Error handling ----------------
    ("ERR-01", "Error handling", "Unknown article returns 404 with a friendly page", "Error handling", "Both", "P2",
     "Guest", "/kumparannews/artikel-tidak-ada-qa-00000000000", "1. Open the URL",
     "HTTP 404; 'Maaf, halaman tidak ditemukan' and 'Lihat konten lain'",
     "Auto: navigation.spec.ts", PASS, PASS, ""),
]

CHARTERS = [
    ("EXP-01", "Login form under adverse input", "Explore login validation with invalid formats, whitespace, very long values and pre-hydration typing",
     "30 min", "Validation is client-side and immediate; Turnstile gates submit; no <form> element so no credential leak (AUTH-17)", "-"),
    ("EXP-02", "Guest permissions on article actions", "Explore what a guest can and cannot do with like / comment / share / report",
     "30 min", "Like and comment send redirect to login; share and report form open for guests; guest can type a whole comment first", "OBS-01"),
    ("EXP-03", "Report form state machine", "Explore reason switching, Lainnya text rules, max length, cancel paths",
     "30 min", "Whitespace accepted as reason; cancel uses history.back and leaves the site when opened directly", "BUG-01, BUG-02"),
    ("EXP-04", "Search input handling", "Explore empty, whitespace, HTML payloads, quick Enter after load",
     "30 min", "Payload safely encoded; whitespace not trimmed; Enter before hydration reloads homepage", "BUG-03, OBS-02"),
    ("EXP-05", "Desktop vs mobile parity", "Walk every core flow on Pixel 7 and iPhone 14 viewports",
     "30 min", "All core functions reachable; mobile uses m.kumparan.com, burger sidebar and different containers", "-"),
    ("EXP-06", "Automation-specific behaviour", "Compare headless default UA vs real UA",
     "15 min", "Default HeadlessChrome UA is served markup without data-qa-id; device descriptors fix it", "OBS-03"),
]

RISKS = [
    ("R1", "Valid user cannot log in or loses session", 2, 3, "AUTH-08, AUTH-10, AUTH-11"),
    ("R2", "Invalid credentials accepted / unclear message", 2, 3, "AUTH-02..05, AUTH-09, AUTH-09B"),
    ("R3", "Guest can perform logged-in actions", 2, 3, "ART-04, CMT-03"),
    ("R4", "Article does not render on a layout", 2, 3, "ART-01, NAV-02"),
    ("R5", "Core function missing on mobile (parity)", 2, 3, "All specs × 3 devices"),
    ("R6", "Logout does not end session", 1, 3, "AUTH-12, AUTH-13"),
    ("R7", "Like count/state wrong", 2, 2, "ART-10, ART-11"),
    ("R8", "Share produces wrong URL", 2, 2, "SHR-01, SHR-02"),
    ("R9", "Report form accepts invalid input / loses user", 2, 2, "RPT-02..09"),
    ("R10", "Search fails or renders injected markup", 1, 3, "SRC-01..05"),
    ("R11", "Broken URLs unhandled", 1, 2, "ERR-01"),
    ("R12", "Cosmetic: theme, login links", 1, 1, "NAV-05, AUTH-15/16"),
]

HEAD_FILL = PatternFill("solid", fgColor="1F3A5F")
HEAD_FONT = Font(bold=True, color="FFFFFF")
THIN = Side(style="thin", color="BFBFBF")
BORDER = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
STATUS_FILL = {
    PASS: PatternFill("solid", fgColor="C6EFCE"),
    FAIL: PatternFill("solid", fgColor="FFC7CE"),
    NR: PatternFill("solid", fgColor="FFEB9C"),
    BLK: PatternFill("solid", fgColor="F4B084"),
    NA: PatternFill("solid", fgColor="EDEDED"),
}


def write_table(ws, headers, rows, widths, status_cols=()):
    ws.append(headers)
    for c in ws[1]:
        c.fill, c.font, c.border = HEAD_FILL, HEAD_FONT, BORDER
        c.alignment = Alignment(vertical="center", wrap_text=True)
    for r in rows:
        ws.append(list(r))
    for row in ws.iter_rows(min_row=2):
        for c in row:
            c.alignment = Alignment(vertical="top", wrap_text=True)
            c.border = BORDER
            if c.column in status_cols and c.value in STATUS_FILL:
                c.fill = STATUS_FILL[c.value]
    for i, w in enumerate(widths, 1):
        ws.column_dimensions[get_column_letter(i)].width = w
    ws.freeze_panes = "B2"
    ws.auto_filter.ref = ws.dimensions


def main():
    wb = Workbook()

    ws = wb.active
    ws.title = "Test Cases"
    headers = ["TC ID", "Module", "Title", "Type", "Platform", "Priority", "Precondition", "Test Data",
               "Steps", "Expected Result", "Automation", "Desktop Result", "Mobile Result", "Notes / Defect"]
    write_table(ws, headers, TC, [10, 14, 38, 20, 10, 8, 22, 24, 40, 46, 22, 12, 12, 34], status_cols=(12, 13))
    dv = DataValidation(type="list", formula1=f'"{PASS},{FAIL},{NR},{BLK},{NA}"', allow_blank=True)
    ws.add_data_validation(dv)
    dv.add(f"L2:M{len(TC) + 1}")

    ws2 = wb.create_sheet("Summary")
    total = len(TC)
    ws2.append(["Metric", "Desktop", "Mobile"])
    for status in (PASS, FAIL, NR, BLK, NA):
        ws2.append([status, sum(1 for t in TC if t[11] == status), sum(1 for t in TC if t[12] == status)])
    ws2.append(["Total cases", total, total])
    ws2.append([])
    ws2.append(["Priority", "Count", ""])
    for p in ("P1", "P2", "P3"):
        ws2.append([p, sum(1 for t in TC if t[5] == p), ""])
    ws2.append([])
    ws2.append(["Type (contains)", "Count", ""])
    for kind in ("Positive", "Negative", "Boundary", "Authorization", "State change", "Data validation",
                 "Error handling", "Exploratory", "Security"):
        ws2.append([kind, sum(1 for t in TC if kind.lower() in t[3].lower()), ""])
    for c in ws2[1]:
        c.fill, c.font = HEAD_FILL, HEAD_FONT
    ws2.column_dimensions["A"].width = 22
    ws2.column_dimensions["B"].width = 12
    ws2.column_dimensions["C"].width = 12

    ws3 = wb.create_sheet("Exploratory")
    write_table(ws3, ["Charter", "Mission", "Focus", "Time-box", "Observations", "Findings"], CHARTERS,
                [10, 30, 50, 10, 60, 16])

    ws4 = wb.create_sheet("Risk Matrix")
    rows = [(rid, desc, l, i, l * i, "P1" if l * i >= 6 else "P2" if l * i >= 3 else "P3", cov)
            for rid, desc, l, i, cov in RISKS]
    write_table(ws4, ["Risk", "Description", "Likelihood (1-3)", "Impact (1-3)", "Score", "Priority", "Covered by"],
                rows, [7, 44, 14, 12, 8, 9, 34])

    OUT.parent.mkdir(exist_ok=True)
    wb.save(OUT)
    print(f"Wrote {OUT} ({total} test cases)")


if __name__ == "__main__":
    main()
