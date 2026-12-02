---
id: T-0901
title: Attempt panel buttons are at least 44 px
kind: bug
status: ready
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/attemptPanel.ts, src/game/minigames/attemptPanel.test.ts]
---
## Goal
Try again, Skip for now and Try it easier (`attemptPanel.ts` ~62-76) are styled only with `padding:8px 20px`, which makes them about 37 px tall on a phone, under 44 px. The panel is `role=status`, not a dialog, so the dialog rule in `index.html` never sizes them. Every mini-game uses this panel after a miss.
## Acceptance
- [ ] A new test fails first: after `buildAttemptPanel`, the `style.minHeight` and `style.minWidth` of `retry`, `skip` and `easier` are each `HIT_CSS`.
- [ ] `a11y.contract.test.ts`, `textScale.test.ts` and `allGames.contract.test.ts` stay green. `corepack pnpm gate` exits 0.
## Notes / DO NOT
Import `HIT_CSS` from `core/uiScale`. Keep the padding. Do not touch `MiniGameScene.ts` or any game file.
