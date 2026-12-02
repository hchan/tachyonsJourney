---
id: T-0575
title: Every mini-game survives being started twice and re-initialised
kind: task
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/allGames.contract.test.ts, src/game/minigames/testing/sceneHarness.ts, docs/TESTING.md]
---
## Goal
Extend the contract test that covers all games. Run each one through start, shut down, start again, then run `init` a second time without shutting down. After the final shutdown, check there are no leftover key, pointer, window, scene-event or DOM handlers. Read `node_modules/phaser/skills/scenes/SKILL.md` first.
## Acceptance
- [ ] A deliberately leaky game, the same pattern as the existing broken example, fails the new check.
- [ ] Any real game that fails gets a `T-new-*` follow-up and is not fixed here.
- [ ] `corepack pnpm gate` exits 0
- [ ] Do NOT run Prettier outside these files
