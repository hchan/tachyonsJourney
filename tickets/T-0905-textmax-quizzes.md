---
id: T-0905
title: textmax QA covers RecapQuiz and TagQuiz
kind: ci
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts, docs/UI-SCALE.md]
---
## Goal
`tools/qa/suites/textmax.ts:173` lists RecapQuiz and TagQuiz as `UNSEEDABLE`, and `docs/UI-SCALE.md` (~:30) says they cannot be reached. They can now: Explore opens RecapQuizPanel and the Fact book opens TagQuizPanel. Add textmax steps that open both panels at 200 % text size and check them like the other panels, then empty `UNSEEDABLE` (remove it if nothing else uses it). Update UI-SCALE.md to say both are covered.
## Acceptance
- [ ] Test (fails first): `UNSEEDABLE` is empty (or gone) and the suite's step list includes RecapQuiz and TagQuiz.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Unit tests only; do not run the real QA browser run. If you must, use our own headless Chrome only, never the owner's browser.
