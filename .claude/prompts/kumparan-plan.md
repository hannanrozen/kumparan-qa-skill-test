---
agent: playwright-test-planner
description: Plan kumparan desktop & mobile tests
---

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
