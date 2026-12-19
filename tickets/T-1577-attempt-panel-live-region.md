---
id: T-1577
title: Miss panel no longer adds a second live region
kind: task
chapter: none
status: ready
priority: normal
size: S
model: sonnet
parent: none
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts, src/game/minigames/MiniGameScene.ts, src/game/minigames/spinpair/SpinPairGame.ts]
---
## Goal
The disposal review found the miss panel (attemptPanel.ts ~l.88) sets `role=status` and `aria-live=polite`, so after a miss a game has two live regions, against the one-live-region rule in MiniGameScene.ts (~l.212). Make the panel a plain region (no role=status, no aria-live) and keep its words announced: move keyboard focus to its "Try again" button when it opens, and give the panel `role=group` with an `aria-label` from its kind line. Also, in SpinPairGame.ts (~l.292) replace `how.style.cssText += ...font...` with `how.style.font = ...`, as StarKitchenGame does. If SpinPairGame.ts lives at a different path, use it and say so.
## Acceptance
- Fails first: attemptPanel.test.ts checks the panel has no `aria-live` and no `role=status`, and that "Try again" has focus after the panel opens.
- No player-facing string changes.
- The gate is green.
