---
id: T-0565
title: Visual QA covers a story beat, a mini-game intro and the attempt panel
kind: ci
status: ready
chapter: all
parent: T-0466
priority: normal
size: M
model: sonnet
depends: []
files: [tools/qa/suites/visual.ts, tools/qa/visual.test.ts, tests/qa/baselines/README.md, tests/qa/baselines/linux/*.png]
---
## Goal
Add `SCREENS` entries (`story-ch02`, `minigame-ch06`, `attempt-ch06`) that reach their state through a seeded save in localStorage. `attempt-ch06` presses Space at a wrong moment. Commit Linux baselines, including `title.png`.
## Acceptance
- [ ] A unit test checks the screen names are unique and include those three plus `title`. It fails on master.
- [ ] The visual suite passes twice in a row on the QA runner, with fewer than 50 differing pixels.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not edit `helpers.ts`. Never write the runner's host details anywhere.
