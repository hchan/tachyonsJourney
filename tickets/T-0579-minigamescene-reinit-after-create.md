---
id: T-0579
title: MiniGameScene.init after create with no shutdown leaks DOM nodes and a window listener
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0562]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/allGames.contract.test.ts]
---
## Goal
When `init` runs again after `create()` with no shutdown in between, it empties `domNodes` without removing the nodes, and the stage frame's window listener is never removed. Fix `init` to remove the tracked nodes and run the stage-frame cleanup before it resets. Turn the `it.todo` into a real test that runs create, init again, then shutdown and checks nothing is left over.
## Acceptance
- [ ] The test passes for every game
- [ ] `corepack pnpm gate` exits 0
## Notes / DO NOT
Read `node_modules/phaser/skills/scenes/SKILL.md`. Run `three-disposal-reviewer` on the change.
