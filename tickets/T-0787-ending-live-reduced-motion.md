---
id: T-0787
title: EndingScene backdrop stops drifting on a live reduced-motion change
kind: feature
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/EndingScene.ts, src/game/scenes/EndingScene.test.ts]
---
## Goal
The ending backdrop takes `reducedMotion` only in its constructor. Listen for `changedata-reducedMotion` (off before on) and set the flag on the live backdrop, so the drift holds from the next frame. Remove the listener on shutdown.
## Acceptance
- [ ] New test: the pose is unchanged between two frames after the change; this fails before.
- [ ] New test: zero listeners after shutdown.
- [ ] `corepack pnpm gate` exits 0.
## Notes / DO NOT
Do not touch EndingScene.memory.test.ts. If the backdrop stage needs a setter, stop and report: src/three files are not in this ticket. No player-facing text changes.
