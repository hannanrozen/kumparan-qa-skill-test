# Playwright Agent: Prompts, Workflow & Review (Task C)

Playwright Test Agents (Playwright ≥ 1.56) ship three agents that work in a loop:

| Agent | Role | Output |
|---|---|---|
| **planner** | Explores the live site through the browser and writes a Markdown test plan | `specs/kumparan-reader.plan.md` |
| **generator** | Turns each plan item into a spec, executing every step live to verify the locators | `tests/agent/*.spec.ts` |
| **healer** | Runs the specs, debugs failures in the browser and patches locators or waits | edits in `tests/agent/` |

## Setup used

```bash
npx playwright init-agents --loop=claude --project=agent-desktop --prompts
```

Generated files: `.claude/agents/playwright-test-{planner,generator,healer}.md`, `.mcp.json` (the `playwright-test` MCP server), `tests/agent/seed.spec.ts`, `specs/README.md`, prompt templates in `.claude/prompts/`.

The **seed** (`tests/agent/seed.spec.ts`) imports the same fixture as Task B. As a result, every page the agents open has ads blocked, kumparan mutations aborted (nothing can be submitted), and `getByTestId` mapped to `data-qa-id`.

> The `playwright-test` MCP server is loaded when a Claude Code session starts. After `init-agents`, restart Claude Code in this folder and approve the `playwright-test` server, then run the prompts below.

## Prompts

### 1. Planner: `.claude/prompts/kumparan-plan.md`

```text
Explore https://kumparan.com as a guest and create a test plan for the core reader functions:
login page validation (do not log in), article view, like (guest), share (copy link, WhatsApp),
comment page, report article form, homepage navigation, search and the 404 page.

Rules:
- Never submit a comment or a report. Opening the form and asserting its state is enough.
- Prefer `data-qa-id` attributes as locators (exposed as `getByTestId` in this project).
  When an element has none, use role/label/text locators. Do not use CSS classes, they are generated.
- Every scenario must contain assertions on visible outcome (URL, text, enabled/disabled state, value).
- Cover happy path, negative, boundary (e.g. 80-char limit of the "Lainnya" report reason) and guest authorization.
- Mark which scenarios differ on mobile (m.kumparan.com: burger menu, `main-content` container).

- Seed file: `tests/agent/seed.spec.ts`
- Test plan: `specs/kumparan-reader.plan.md`
```

Then repeat for mobile:

```text
Using the same seed, explore https://kumparan.com with a Pixel 7 viewport (project agent-mobile).
Append a "Mobile" section to specs/kumparan-reader.plan.md covering the burger sidebar, mobile search
(/search page), and the article share bar (Instagram / WhatsApp / copy / more).
```

### 2. Generator: `.claude/prompts/kumparan-generate.md`

```text
Generate Playwright tests for every scenario in `specs/kumparan-reader.plan.md`.

- Seed file: `tests/agent/seed.spec.ts` (import `test`/`expect` from `../web/fixtures/test`)
- Save one spec file per plan section under `tests/agent/`, e.g. `tests/agent/report-article.spec.ts`.
- Use `page.getByTestId('<data-qa-id>')` first; fall back to `getByRole` / `getByText`.
- Navigate with `{ waitUntil: 'load' }` (kumparan ignores clicks before hydration).
- Never click "Laporkan" (report submit) or the comment send button.
- Each test must end with at least one `expect` on the outcome.
```

### 3. Healer: `.claude/prompts/kumparan-heal.md`

```text
Run `npx playwright test --project=agent-desktop --project=agent-mobile` and fix every failing test in `tests/agent/`.
Keep `data-qa-id` locators, keep the assertions (do not delete them to make a test pass) and
never add `waitForTimeout`. If a failure is a real product defect, mark the test with `test.fail()` and a comment.
```

## Why the prompts look like this

The safety rules come first: the agent is told not to submit anything, and the seed's mutation guard blocks it anyway if the agent ignores that.

The locator policy is written out because the generator otherwise picks whatever the accessibility snapshot shows, usually text. Naming `data-qa-id` and banning the generated CSS classes keeps the specs maintainable.

Asking for an assertion on the visible outcome stops tests that only click through a page and end without checking anything.

The domain hints (hydration, `main-content` on mobile, the 80-character limit) come from my manual exploration in Task A. Without them the agent would rediscover them slowly, and the healer would likely paper over them with sleeps.

## Review checklist applied to agent output

| Check | Action when it fails |
|---|---|
| Uses `getByTestId` where an id exists | Replace text/CSS locator |
| Every test has a meaningful `expect` on the outcome | Add the assertion from the plan |
| No `waitForTimeout`, no `force: true` | Replace with web-first assertion |
| No click on report submit or comment send | Remove the step |
| No article-specific text hard-coded | Use structure or the `articlePath` fixture |
| Test title carries the plan ID | Rename for traceability with `test-cases.xlsx` |

## Run log & comparison with Task B

Run date: 28 Nov 2026. Results and defect candidates are in [execution-report.md, section 6](execution-report.md#6-task-c-playwright-agent).

### What each agent did

| Step | Output | Human intervention needed |
|---|---|---|
| Planner | `specs/kumparan-reader.plan.md`: 10 suites, 58 scenarios (AG-&lt;AREA&gt;-NN), explored live on desktop and Pixel 7 | Seed was hidden by `testIgnore: /seed\.spec\.ts/` on the agent projects → "seed test not found". Removed it, then reconnected the MCP server (it caches the config at start-up). |
| Generator | 10 spec files in `tests/agent/`, one per suite, all reusing the Task B fixture (`articlePath`, `openedUrls`, write guard) | Left 6 superseded stub files (`tests/agent/login/`); deleted. It had no shell, so nothing was run yet. |
| Healer | 14 fixes over 7 files; 2 tests marked `test.fail()` as product defects | Left a scratch file (`zz-probe.spec.ts`); deleted. Its mobile fix turned the write guard off for the whole mobile suite; narrowed by hand to the single like test. |

### Review of the agent output (checklist above)

| Check | Result |
|---|---|
| `getByTestId` where an id exists | Yes. Role/text only where no `data-qa-id` exists (Instagram "Bagikan", mobile "Laporkan Tulisan") |
| Every test ends with an outcome `expect` | Yes |
| No `waitForTimeout` / `force: true` | Yes (grep: 0 hits) |
| No click on report submit / comment send | Yes. Write guard still on everywhere except the guest-like tests, which need `CreateLike` to reach the server to observe the `Unauthenticated` → `/login` redirect |
| No hard-coded article text | Yes. Article discovered at runtime via `articlePath` |
| Test title carries plan ID | Yes |

### Healer fixes

- Strict-mode collisions: `author-name`, `comment-section` and the "N Komentar" heading each matched 2 elements → scoped or filtered.
- `btn-report` is both the article link and the form submit → always scoped (`story-footer`).
- Login eye icon changes its id from `eye` to `eye-off` while the password is visible.
- Footer links moved into the header "more" popover; the test opens it first.
- Carousel and Pixel 7 sidebar items were partly off-screen → `scrollIntoViewIfNeeded` before `toBeInViewport`.
- None of the fixes removed or weakened an assertion.

### Agent vs Task B (hand-written)

| | Task B (manual) | Task C (agent) |
|---|---|---|
| Scenarios | 41 per device (+21 API) | 58 (48 desktop, 10 mobile; the planner reported 66, a miscount) |
| Structure | Page Objects, one spec per feature | Flat specs, locators inline; no Page Objects |
| Locator quality | `data-qa-id` via POs | `data-qa-id` first, matched the policy after review |
| Defects found | BUG-01..04, OBS-01..04 | Re-found BUG-01 and OBS-01; 3 new candidates, 2 confirmed manually (BUG-05, BUG-06), 1 false positive (AG-LIKE-02) |
| Human effort | Exploration + writing | Prompting, 2 config/infra fixes, cleanup, 1 safety correction, review |

In short, the agents covered more scenarios and found real issues (2 of 3 candidates confirmed; the third was an automation artefact the healer mislabelled as a product defect, which is why every `test.fail()` from an agent is checked by hand), but needed a human for setup problems, file cleanup and one safety regression (the guard scope). Their specs duplicate locators across files, so for long-term maintenance the Task B Page Object suite stays the primary one and the agent specs serve as broad exploratory regression.

### Update after the kumparan redesign (11 Dec 2026)

kumparan replaced its web UI after this run, and most agent specs failed on missing `data-qa-id`s. The ten specs were updated by hand rather than by re-running the healer: the change was a full redesign, not drift, and new flows (reaction picker, comment panel, search overlay) needed new assertions that the healer would not invent. Plan ids are unchanged; where a feature disappeared the test now covers its replacement (see `docs/execution-report.md` section 7).
