---
agent: playwright-test-healer
description: Fix failing kumparan agent tests
---

Run `npx playwright test --project=agent-desktop --project=agent-mobile` and fix every failing test in `tests/agent/`.
Keep `data-qa-id` locators, keep the assertions (do not delete them to make a test pass) and
never add `waitForTimeout`. If a failure is a real product defect, mark the test with `test.fail()` and a comment.
