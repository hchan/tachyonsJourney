---
id: T-0970
title: Star Kitchen - gentle win sparkle
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0963]
files: [src/game/minigames/kitchen/StarKitchenGame.ts, src/game/minigames/kitchen/StarKitchenGame.test.ts]
---
## Goal
Call `winSparkle(this, cx, cy, !!this.miniInit.reducedMotion)` once just before `win()` (~171), centred on the grid, the way ColourPickGame.ts ~146 does.
## Acceptance
- [ ] Tests (fail first): a win creates one sparkle (12 sparks, or 1 spark with reduced motion); a miss creates none; shutdown leaves no spark objects.
- [ ] `corepack pnpm gate` exits 0. Main session runs three-disposal-reviewer.
## Notes / DO NOT
Build only after T-0963 lands (same files).
