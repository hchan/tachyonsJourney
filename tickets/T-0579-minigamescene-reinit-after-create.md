---
id: T-0579
title: MiniGameScene.init after create with no shutdown leaks DOM nodes and a window listener
kind: bug
status: draft
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: [T-0562]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/allGames.contract.test.ts]
---
## Goal
`init` resets `domNodes.length = 0` without removing the nodes, and the stage frame's window listener is not torn down, when `init` runs again after `create()` with no shutdown. Every game inherits this. Remove the tracked nodes and run the stage-frame cleanup in `init` before resetting, then turn the `it.todo` in `allGames.contract.test.ts` into a real check (create, reinit, shutdown, no leftovers).
## Acceptance
- [ ] The todo in allGames.contract.test.ts is a passing test for every game
- [ ] `corepack pnpm gate` exits 0
