import { test as base, devices, expect } from '@playwright/test';
import webData from '../../../test-data/web.json';
import { ArticlePage, CommentPage, HomePage, LoginPage, ReportPage, SearchPage } from '../pages';

/**
 * Third-party ad / analytics hosts. They are blocked to remove the biggest source of flakiness
 * (overlays that intercept clicks, slow network idle). First-party kumparan requests are untouched.
 */
const BLOCKED_HOSTS = [
  'doubleclick.net', 'googlesyndication.com', 'googletagservices.com', 'adservice.google',
  'google-analytics.com', 'analytics.google.com', 'googletagmanager.com', 'facebook.net',
  'connect.facebook', 'criteo', 'taboola', 'outbrain', 'adnxs', 'amazon-adsystem', 'scorecardresearch',
  'teads', 'smartadserver', 'pubmatic', 'rubiconproject', 'openx', 'tiktok', 'hotjar', 'clarity.ms',
];

/** kumparan's own telemetry endpoints (POST-only, no user content). */
const TELEMETRY_HOST = /^(sentry|un|ktracker)\.kumparan\.com$/;

type Options = {
  /** Let kumparan GraphQL mutations through. Only the like/unlike state test enables this. */
  allowMutations: boolean;
};

type PageFixtures = {
  /** GraphQL mutations that the guard aborted during the test (proves nothing was submitted). */
  blockedMutations: string[];
  home: HomePage;
  login: LoginPage;
  article: ArticlePage;
  comment: CommentPage;
  report: ReportPage;
  search: SearchPage;
  /** kumparan GraphQL write operations (CreateComment, createReaction, DeleteX...) seen in this test, with the server's error code. */
  writeAttempts: { operation: string; errorCode: string | null }[];
  /** Records URLs passed to window.open instead of opening external sites (share buttons). */
  openedUrls: () => Promise<string[]>;
};

type WorkerFixtures = {
  /** A live news article path picked once per worker; falls back to test-data when discovery fails. */
  articlePath: string;
};

export const test = base.extend<Options & PageFixtures & { blockThirdParty: void; dismissPromos: void }, WorkerFixtures>({
  allowMutations: [false, { option: true }],

  /**
   * kumparan intermittently answers 5xx ("Aku memperbaiki diri dulu ya") for a few seconds.
   * page.goto retries such answers twice so one blip does not fail a whole test.
   */
  page: async ({ page }, use) => {
    const goto = page.goto.bind(page);
    page.goto = async (url, options) => {
      let response = await goto(url, options);
      for (let attempt = 0; attempt < 2 && (response?.status() ?? 200) >= 500; attempt++) {
        await page.waitForTimeout(3_000);
        response = await goto(url, options);
      }
      return response;
    };
    await use(page);
  },

  /**
   * Safety net for the "never submit comments/reports" rule. Deny-by-default: every non-GET request
   * to a kumparan host is aborted unless it is a GraphQL read whose operations are all queries.
   * (A keyword match on "mutation" was NOT enough: the comment write does not use that shape.)
   */
  blockedMutations: [
    async ({ context, allowMutations }, use) => {
      const blocked: string[] = [];
      await context.route(
        (url) => url.hostname.endsWith('kumparan.com'),
        async (route) => {
          const req = route.request();
          if (['GET', 'HEAD', 'OPTIONS'].includes(req.method())) return route.fallback();
          // first-party telemetry (error reporting, page-view tracking) is not user content: drop it quietly
          if (TELEMETRY_HOST.test(new URL(req.url()).hostname)) return route.abort();
          if (allowMutations) return route.fallback();
          const body = req.postData() ?? '';
          let isReadOnlyGraphQL = false;
          try {
            const ops = [JSON.parse(body)].flat() as { query?: string }[];
            isReadOnlyGraphQL = ops.length > 0 && ops.every((o) => typeof o.query === 'string' && /^\s*(query\b|\{)/.test(o.query));
          } catch {
            isReadOnlyGraphQL = false;
          }
          if (isReadOnlyGraphQL) return route.fallback();
          blocked.push(`${req.method()} ${new URL(req.url()).pathname} ${body.match(/"operationName"\s*:\s*"(\w+)"/)?.[1] ?? ''}`.trim());
          return route.abort();
        },
      );
      await use(blocked);
    },
    { auto: true },
  ],

  blockThirdParty: [
    async ({ context }, use) => {
      await context.route(
        (url) => BLOCKED_HOSTS.some((h) => url.hostname.includes(h)),
        (route) => route.abort(),
      );
      await use();
    },
    { auto: true },
  ],

  /**
   * kumparan shows promo pop-ups at random moments (e.g. "Video Story · Jelajahi Sekarang").
   * addLocatorHandler closes them whenever they appear and block an action, without sleeps.
   */
  dismissPromos: [
    async ({ page }, use) => {
      const promoCta = page.getByRole('button', { name: 'Jelajahi Sekarang' });
      await page.addLocatorHandler(
        promoCta,
        async () => {
          const card = page.locator('div', { has: promoCta }).last();
          const close = page
            .locator('div', { has: promoCta })
            .locator('[data-qa-id="close"], [data-qa-id*="close"], button[aria-label*="close" i]')
            .first();
          if (await close.isVisible().catch(() => false)) await close.click().catch(() => {});
          else await page.keyboard.press('Escape');
          await card.waitFor({ state: 'hidden', timeout: 3_000 }).catch(() => {});
        },
        // never block the test waiting for the pop-up to vanish; the next action retries anyway
        { noWaitAfter: true },
      );
      await use();
    },
    { auto: true },
  ],

  articlePath: [
    async ({ browser }, use, workerInfo) => {
      let path = webData.fallbackArticlePath;
      // Each device project gets a different story so logged-in state changes (reactions) never collide
      // when desktop and mobile run in parallel with the same account.
      const projectIndex = Math.max(0, workerInfo.config.projects.findIndex((p) => p.name === workerInfo.project.name));
      // The channel page is rendered client-side since the December 2026 redesign, so read the links
      // from a real (desktop) browser page instead of the raw HTML.
      const ctx = await browser.newContext({ ...devices['Desktop Chrome'] });
      try {
        await ctx.route((url) => BLOCKED_HOSTS.some((h) => url.hostname.includes(h)), (route) => route.abort());
        const page = await ctx.newPage();
        await page.goto('https://kumparan.com/kumparannews', { waitUntil: 'load' });
        await page.locator('a[href^="/kumparannews/"]').first().waitFor({ timeout: 15_000 });
        const hrefs = await page.$$eval('a[href^="/kumparannews/"]', (as) => as.map((a) => a.getAttribute('href') ?? ''));
        // regular text stories only: photo/video stories have a different layout
        const links = [...new Set(hrefs)].filter((h) => /\/kumparannews\/[a-z0-9-]+-[0-9A-Za-z]{11}$/.test(h) && !/\/(foto|video)-/.test(h));
        if (links.length) path = links[projectIndex % links.length];
      } catch {
        /* keep fallback */
      } finally {
        await ctx.close();
      }
      await use(path);
    },
    { scope: 'worker' },
  ],

  home: async ({ page, isMobile }, use) => use(new HomePage(page, isMobile)),
  login: async ({ page, isMobile }, use) => use(new LoginPage(page, isMobile)),
  article: async ({ page, isMobile }, use) => use(new ArticlePage(page, isMobile)),
  comment: async ({ page, isMobile }, use) => use(new CommentPage(page, isMobile)),
  report: async ({ page, isMobile }, use) => use(new ReportPage(page, isMobile)),
  search: async ({ page, isMobile }, use) => use(new SearchPage(page, isMobile)),

  writeAttempts: async ({ page }, use) => {
    const attempts: { operation: string; errorCode: string | null }[] = [];
    page.on('response', async (res) => {
      const req = res.request();
      if (req.method() !== 'POST' || !/graphql/.test(req.url())) return;
      const op = (req.postData() ?? '').match(/"operationName"\s*:\s*"((?:create|update|delete|add|remove|submit|post)\w*)"/i)?.[1];
      if (!op) return;
      const body = await res.json().catch(() => null);
      const errors = [body].flat().flatMap((b: any) => b?.errors ?? []);
      attempts.push({ operation: op, errorCode: errors[0]?.extensions?.code ?? null });
    });
    await use(attempts);
  },

  openedUrls: async ({ page }, use) => {
    await page.addInitScript(() => {
      (window as any).__opened = [];
      window.open = ((url?: string | URL) => {
        (window as any).__opened.push(String(url));
        return null;
      }) as typeof window.open;
    });
    await use(() => page.evaluate(() => (window as any).__opened as string[]));
  },
});

export { expect };
export const data = webData;
