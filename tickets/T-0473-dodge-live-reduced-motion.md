---
id: T-0473
title: Dodge trims or restores its star field when reduced motion changes mid-game
kind: feature
status: ready
priority: high
chapter: all
parent: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/dodge/DodgeGame.ts, src/game/minigames/dodge/DodgeGame.test.ts, src/game/minigames/MiniGameScene.ts]
---
## Goal

DodgeGame sets its star count (`STAR_COUNT` or a quarter of it) once per attempt, so changing reduced motion mid-game does nothing until the next attempt. Override `onReducedMotionChange` so that turning it on drops to the quarter count at once, and turning it off brings the full count back. Use the same seeded rng. Replace the comment at `MiniGameScene.ts:120` with: "Games may opt in to live changes in both directions through onReducedMotionChange".

## Acceptance

- [ ] Test: flip the registry key on and then off mid-attempt (through the registry `changedata-reducedMotion` path); the star count follows each time. Teardown leaves no listeners behind.
- [ ] Tests fail first, then pass.
- [ ] `corepack pnpm gate` exits 0.

## Notes / DO NOT

No per-frame increments. Run three-disposal-reviewer.
