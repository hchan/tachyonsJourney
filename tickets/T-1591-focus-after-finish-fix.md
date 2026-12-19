---
id: T-1591
title: Move focus off the hidden panel after Skip or win
kind: fix
chapter: none
status: ready
priority: low
size: S
model: sonnet
parent: none
depends: [T-1590]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/afterFinish.contract.test.ts, src/game/minigames/skipKeyboard.contract.test.ts]
---
## Goal
T-1590 found that after Skip (all mini-games) `document.activeElement` is still the Skip button inside the now-hidden attempt panel. In `syncHintButton` (MiniGameScene.ts), when `flow.finished` hides the panel and Hint button, move focus to a visible element (or blur it) if the focused element is inside a hidden node.
## Acceptance
- In afterFinish.contract.test.ts change the `it.fails` focus checks to plain `it`; they pass.
- The gate is green.
