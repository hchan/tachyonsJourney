---
id: T-0834
title: QA suite textmax - panels fit the viewport at 200 % text
kind: ci
status: ready
chapter: all
parent: none
priority: high
size: M
model: sonnet
depends: [T-0823]
files: [tools/qa/suites/textmax.ts, tools/qa/suites/textmax.test.ts, tools/qa/run.ts, docs/UI-SCALE.md]
---
## Goal
Check in a real (headless) browser that the 'max' text size (T-0823) leaves every panel usable.
## Acceptance
- [ ] `textmax.test.ts` tests a pure `panelProblems(box, viewport, scroll)`: a panel is OK if its box is inside the viewport, or if it is a scroll container (`scrollHeight > clientHeight`, overflow auto or scroll) whose action buttons can be scrolled into view. It fails first because the module is missing.
- [ ] `corepack pnpm qa textmax --local` seeds a save with `settings.textSize: 'max'` and checks Settings, Pause, EndingChoice (ch12 choice step), and RecapQuiz and TagQuiz if a seedable step reaches them, at both 1280x720 and 1024x768. Each problem is listed by panel name and viewport.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
- Headless Chrome only, our own flags; kill only our PIDs.
- Import `seedExpression` from `visual.ts` and use the helpers read-only. Never edit `tools/qa/helpers*` or `playthrough*` (T-0826 is editing them).
- Report overflow, don't fix the CSS. List failing panels in your report as `T-new-*` follow-ups.
