---
id: T-0285
title: TitleScene backdrop survives fast restart and mount failure
kind: bug
status: ready
chapter: none
parent: none
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
three-disposal-reviewer (2026-11-30). `mountBackdrop` awaits getThreeHost; a restart during the await passes the `alive` check, so two PlanetStages are built and `this.stage` points at the last. Use a generation counter (bump in init and teardown, capture before await, bail if changed). Also: if `host.mountForScene` throws, dispose the new stage and clear the ref.

## Acceptance
- [ ] Test: restart during a pending host promise builds one stage only.
- [ ] Test: a throwing mountForScene disposes the stage.
- [ ] `corepack pnpm gate` exits 0; three-disposal-reviewer clean.
