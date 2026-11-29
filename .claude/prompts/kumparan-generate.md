---
agent: playwright-test-generator
description: Generate kumparan tests from the plan
---

Generate Playwright tests for every scenario in `specs/kumparan-reader.plan.md`.

- Seed file: `tests/agent/seed.spec.ts` (import `test`/`expect` from `../web/fixtures/test`)
- Save one spec file per plan section under `tests/agent/`, e.g. `tests/agent/report-article.spec.ts`.
- Use `page.getByTestId('<data-qa-id>')` first; fall back to `getByRole` / `getByText`.
- Navigate with `{ waitUntil: 'load' }` (kumparan ignores clicks before hydration).
- Never click "Laporkan" (report submit) or the comment send button.
- Each test must end with at least one `expect` on the outcome.
