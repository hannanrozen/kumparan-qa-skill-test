import { test, expect, data } from '../fixtures/test';
import { ArticlePage } from '../pages';

const slugOf = (path: string) => path.split('/').pop()!;

test.describe('Report article (never submitted) @report', () => {
  test('RPT-01 report link opens the report form for the article', async ({ article, report, articlePath }) => {
    await article.goto(articlePath);
    await article.openReport();
    await report.expectLoaded();
    await expect(report.page).toHaveURL(new RegExp(ArticlePage.storyId(articlePath)));
  });

  test.describe('form', () => {
    test.beforeEach(async ({ report, articlePath }) => {
      await report.goto(slugOf(articlePath));
    });

    test('RPT-02 shows all six report reasons', async ({ report }) => {
      await expect(report.options).toHaveCount(data.reportReasons.length);
      for (const reason of data.reportReasons) {
        await expect(report.main.getByText(reason, { exact: true })).toBeVisible();
      }
    });

    test('RPT-03 submit is disabled until a reason is chosen', async ({ report }) => {
      await expect(report.submit).toBeDisabled();
      await report.option(0).click();
      await expect(report.submit).toBeEnabled();
    });

    test('RPT-04 "Lainnya" requires a written reason', async ({ report }) => {
      await report.option(5).click();
      await expect(report.otherReason).toBeVisible();
      await expect(report.submit).toBeDisabled();
      await report.otherReason.fill('Judul tidak sesuai isi');
      await expect(report.submit).toBeEnabled();
      await report.otherReason.fill('');
      await expect(report.submit).toBeDisabled();
    });

    test('RPT-05 "Lainnya" reason is capped at 80 characters', async ({ report }) => {
      const max = data.reportOtherMaxLength;
      await report.option(5).click();
      await report.otherReason.fill('x'.repeat(max - 1));
      await expect(report.otherReason).toHaveValue('x'.repeat(max - 1));
      await report.otherReason.fill('x'.repeat(max + 20));
      await expect(report.otherReason).toHaveValue('x'.repeat(max));
      await expect(report.page.getByText(`${max}/${max}`)).toBeVisible();
    });

    for (const [label, value] of [['spaces', '     '], ['line breaks', '\n\n']]) {
      test(`RPT-06 reason made only of ${label} must not enable submit`, async ({ report }) => {
        test.info().annotations.push({ type: 'issue', description: 'BUG-01: blank "Lainnya" reason enables "Laporkan"' });
        test.fail(true, 'Known defect BUG-01, see docs/bug-report.md');
        await report.option(5).click();
        await expect(report.otherReason).toBeVisible();
        await report.otherReason.fill(value);
        await expect(report.otherReason).toHaveValue(value);
        await expect(report.submit).toBeDisabled({ timeout: 3_000 });
      });
    }

    test('RPT-07 switching from "Lainnya" to a preset reason hides the text field', async ({ report }) => {
      await report.option(5).click();
      await expect(report.otherReason).toBeVisible();
      await report.option(1).click();
      await expect(report.otherReason).toBeHidden();
      await expect(report.submit).toBeEnabled();
    });

    test('RPT-09 cancel on a directly opened report page keeps the user on kumparan', async ({ report, page }) => {
      test.info().annotations.push({ type: 'issue', description: 'BUG-02: cancel navigates to about:blank' });
      test.fail(true, 'Known defect BUG-02, see docs/bug-report.md');
      await report.cancel.click();
      await expect(page).toHaveURL(/kumparan\.com/, { timeout: 5_000 });
    });
  });

  test('RPT-08 cancel returns to the article without reporting', async ({ article, report, page, articlePath }) => {
    await article.goto(articlePath);
    await article.openReport();
    await report.expectLoaded();
    await report.option(0).click();
    await report.cancel.click();
    await expect(page).toHaveURL(new RegExp(ArticlePage.storyId(articlePath)));
    await expect(page).not.toHaveURL(/\/report\//);
    await expect(article.title).toBeVisible();
  });
});
