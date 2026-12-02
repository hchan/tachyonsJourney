---
id: T-0792
title: Choice and quiz panels scroll instead of overflowing at huge text
kind: bug
status: ready
chapter: all
parent: none
priority: high
size: M
model: sonnet
depends: []
files: [src/game/ui/EndingChoicePanel.ts, src/game/ui/EndingChoicePanel.test.ts, src/game/ui/RecapQuizPanel.ts, src/game/ui/RecapQuizPanel.test.ts, src/game/ui/TagQuizPanel.ts, src/game/ui/TagQuizPanel.test.ts]
---
## Goal
These three panel roots set no `max-height` or `overflow`. At `huge` text size times `--ui-scale`, the lower buttons fall off the stage.
## Acceptance
- [ ] Each test checks that the root has `max-height:100%`, `overflow-y:auto` and `box-sizing:border-box`. Fails today.
- [ ] Focus order and the existing tests are unchanged. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not touch panels.a11y.contract.test.ts or docs/ACCESSIBILITY.md.
