---
id: T-0662
title: Mini-game contract tests use real ids and cover every mapped scene
kind: task
status: ready
chapter: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/reducedMotion.contract.test.ts, src/game/minigames/a11y.contract.test.ts, src/game/minigames/contractIds.test.ts]
---
## Goal
reducedMotion.contract uses `ch10.barcode` and a11y.contract uses `bonus.*`. Neither id is in `MINIGAME_SCENES`. Switch both to the map ids. Add contractIds.test.ts: every distinct SceneKey in `MINIGAME_SCENES` has a case in both contract lists, so a new game cannot skip the contracts.
## Acceptance
- [ ] The new test fails first if a case is removed.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do NOT run Prettier outside these files. Do not edit textScale.test.ts.
