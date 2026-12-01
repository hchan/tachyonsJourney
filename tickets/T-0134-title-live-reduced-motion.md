---
id: T-0134
title: Title applies reduced-motion changes to the planet live
kind: bug
status: ready
chapter: none
parent: T-0060
size: S
model: sonnet
depends: [T-0060]
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts, docs/PLAYER-SHELL.md]
---
## Goal
`PlanetStage.setReducedMotion` exists but nothing calls it. In `TitleScene`, keep a reference to the mounted `PlanetStage` and call `setReducedMotion` when the player changes the reduced-motion setting in the settings panel (the `onChange` patch in `createTitleController`) or the OS preference changes. Also stop or restart the title pulse tween. Drop the stage reference on shutdown.

## Acceptance
- [ ] A test that a settings change reaches the stage, failing before.
- [ ] `docs/PLAYER-SHELL.md` line about "nothing calls it yet" is updated.
- [ ] `corepack pnpm gate` exit 0.
