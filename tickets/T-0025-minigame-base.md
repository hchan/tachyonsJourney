---
id: T-0025
title: MiniGameScene base and PlaceholderMiniGame
kind: feature
status: ready
chapter: all
parent: none
size: S
model: sonnet
depends: [T-0006]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/PlaceholderMiniGame.ts]
---
## Goal
Contract: init, pause, a finish(result) that fires once, retry, skip after 2 fails, no game over. Placeholder shows Mission/Game text with Win and Skip.

## Acceptance
- [ ] gate passes.
