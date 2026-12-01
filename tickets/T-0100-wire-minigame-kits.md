---
id: T-0100
title: Wire the built mini-game kits into the real game
kind: code
status: done
chapter: all
parent: none
size: S
model: opus
depends: [T-0025, T-0047, T-0048, T-0049, T-0051, T-0052]
files: [src/game/scenes/keys.ts, src/game/scenes/registry.ts, src/game/scenes/minigameMap.ts, src/game/scenes/minigameMap.test.ts, src/main.ts]
---
## Goal
Register the dodge, colour-pick, zone, timing and ratio scenes and map chapters 1, 4, 5, 6, 7, 9 and 11 (plus fusion for 2) to them. Chapters 3, 8, 10 and 12 keep the placeholder.

## Acceptance
- [x] A test checks every mapped id exists in CHAPTERS and every key is a known scene key.
- [x] `corepack pnpm gate` passes.
