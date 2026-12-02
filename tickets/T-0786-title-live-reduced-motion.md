---
id: T-0786
title: TitleScene follows a live reduced-motion change
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
TitleScene reads REDUCED_MOTION_REGISTRY_KEY only in create. Settings opens from the Title, so a player who turns on Less motion there still sees motion. Listen for `changedata-reducedMotion` (off before on); when it turns on, stop the tween and snap to its end state. Remove the listener on shutdown.
## Acceptance
- [ ] New test: emit the change, then the tween is stopped and the target is at its end value; this fails before the change.
- [ ] New test: one listener after a restart, zero after shutdown.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not touch TitleScene.memory.test.ts. A change from on to off does nothing mid-scene. No player-facing text changes.
