import { test, expect, data } from '../fixtures/test';
import { ArticlePage } from '../pages';

test.describe('Article - view @article', () => {
  test.beforeEach(async ({ article, articlePath }) => {
    await article.goto(articlePath);
  });

  test('ART-01 article shows title, metadata and body @smoke', async ({ article }) => {
    await expect(article.title).not.toBeEmpty();
    await expect(article.channel).toBeVisible();
    await expect(article.author).toBeVisible();
    await expect(article.publishDate).toHaveText(/\d{1,2} \w+ \d{4}/);
    await expect(article.readingTime).toHaveText(/\d+\s*menit/i);
    await expect(article.paragraphs.first()).not.toBeEmpty();
    await expect(article.likeButton).toBeVisible();
    await expect(article.commentButton).toBeVisible();
  });

  test('ART-02 page title and canonical URL match the article', async ({ article, page, articlePath }) => {
    const heading = (await article.title.innerText()).trim();
    await expect(page).toHaveTitle(new RegExp(heading.slice(0, 30).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
    await expect(page).toHaveURL(new RegExp(ArticlePage.storyId(articlePath)));
  });

  test('ART-03 breadcrumb leads back to the homepage', async ({ article, page }) => {
    await expect(article.breadcrumb).toHaveText('Beranda');
    await article.breadcrumb.click();
    await expect(page).toHaveURL(/kumparan\.com\/?$/);
  });
});

test.describe('Article - guest authorization @article @authz', () => {
  // Guest context carries no session, so the app's write request is allowed through on purpose:
  // the assertion is that the SERVER rejects it (Unauthenticated), not just that the UI redirects.
  test.use({ allowMutations: true });

  test('ART-04 guest pressing like is rejected by the server and sent to login', async ({ article, articlePath, page, writeAttempts }) => {
    await article.goto(articlePath);
    const before = await article.likeCount();
    await article.likeButton.click();
    await expect(page).toHaveURL(/\/login/);
    expect(writeAttempts).toContainEqual({ operation: 'CreateLike', errorCode: 'Unauthenticated' });
    expect(writeAttempts.every((a) => a.errorCode === 'Unauthenticated')).toBe(true);
    await page.goBack();
    await expect(article.title).toBeVisible();
    expect(await article.likeCount()).toBe(before);
  });
});

test.describe('Article - share @share', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('SHR-01 copy link shows confirmation and copies the article URL', async ({ article, articlePath, page }) => {
    await article.goto(articlePath);
    await article.copyLink.click();
    await expect(article.alertMessage).toHaveText(data.messages.copySuccess);
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain(ArticlePage.storyId(articlePath));
    expect(copied).toMatch(/utm_medium=copy-to-clipboard/);
  });

  test('SHR-02 WhatsApp share opens a pre-filled WhatsApp message', async ({ article, articlePath, openedUrls }) => {
    await article.goto(articlePath);
    const title = (await article.title.innerText()).trim();
    await article.shareWhatsApp.click();
    await expect.poll(openedUrls).toHaveLength(1);
    const [shareUrl] = await openedUrls();
    expect(shareUrl).toMatch(/^https:\/\/(api\.whatsapp\.com\/send|wa\.me)/);
    const text = new URL(shareUrl).searchParams.get('text') ?? '';
    expect(text).toContain(title.slice(0, 20));
    expect(text).toContain(ArticlePage.storyId(articlePath));
  });
});

test.describe('Article - comment (never submitted) @comment', () => {
  // These tests run as a guest (no session): writes cannot be attributed to any account.
  test.use({ allowMutations: true });
  test('CMT-01 comment button opens the comment page for the same story', async ({ article, comment, articlePath }) => {
    await article.goto(articlePath);
    await article.commentButton.click();
    await comment.expectLoaded();
    await expect(comment.page).toHaveURL(new RegExp(ArticlePage.storyId(articlePath)));
    await expect(comment.sendButton).toBeVisible();
  });

  test('CMT-02 empty comment list shows an empty state or existing comments', async ({ article, comment, articlePath }) => {
    await article.goto(articlePath);
    const count = Number((await article.commentButton.innerText()).replace(/\D/g, '') || 0);
    await article.commentButton.click();
    await comment.expectLoaded();
    await expect(comment.counterTitle).toHaveText(`${count} Komentar`);
    if (count === 0) {
      await expect(comment.emptyState).toHaveText(data.messages.noComment);
    } else {
      await expect(comment.emptyState).toHaveCount(0);
    }
  });

  test('CMT-03 guest comment is rejected by the server and redirected to login @authz', async ({
    article, comment, articlePath, page, writeAttempts,
  }) => {
    await article.goto(articlePath);
    await article.commentButton.click();
    await comment.expectLoaded();
    await comment.input.fill('Komentar guest - tidak boleh terkirim');
    await comment.sendButton.click();
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByText(/Login dulu biar bisa komen/)).toBeVisible();
    // any write the app attempted as a guest must have been refused by the server
    expect(writeAttempts.every((a) => a.errorCode === 'Unauthenticated')).toBe(true);
  });
});
