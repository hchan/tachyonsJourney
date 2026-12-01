---
id: T-0215
title: Render-scale plugin survives scene restarts (one game-level resize listener)
kind: code
status: ready
chapter: none
parent: T-0206
size: S
model: sonnet
depends: [T-0206]
files: [src/game/renderScale.ts, src/game/renderScale.test.ts, src/game/ui/stageFrame.ts, src/game/ui/stageFrame.test.ts]
---
## Goal
Disposal review of T-0206 (blocker): `boot()` runs once per scene, but SHUTDOWN/DESTROY are registered with `once` and `release()` removes the START/CREATE/scale RESIZE listeners, so after a scene's first shutdown its zoom is never reapplied on restart. Fix:
1. Register scene START/CREATE with `on`; SHUTDOWN only stops applying, never unregisters; DESTROY removes them.
2. Exactly one listener on `game.scale` RESIZE for the whole game (not one per scene), removed on game DESTROY; it recomputes k, calls setGameSize if changed, then applies zoom to active scenes' main cameras.
3. stageFrame: tolerate two frames briefly existing (scene overlap): use a class / data attribute instead of a fixed id, or reuse an existing frame; document that the canvas parent must be positioned.
Test with fakes: restart a scene twice, apply still runs, listener counts stay at 1.

## Acceptance
- [ ] Tests above fail on the old code; `corepack pnpm gate` green.
