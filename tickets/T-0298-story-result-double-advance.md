---
id: T-0298
title: Enter or Space advances one card, not two
kind: bug
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts, src/game/scenes/ResultScene.ts, src/game/scenes/ResultScene.test.ts]
---
## Goal
three-disposal-reviewer (2026-11-30), unverified: StoryScene (~172) and ResultScene (~134) bind Phaser `keydown-ENTER`/`keydown-SPACE` while the focused DOM Next button also fires `click` on those keys, so one press may advance two cards. Confirm with a test, then keep one path (the focused button), keeping keyboard play working when the button is not focused.

## Acceptance
- [ ] Test: one Enter on the focused Next advances exactly one card.
- [ ] `corepack pnpm gate` exits 0.
