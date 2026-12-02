---
id: T-0712
title: RedshiftGame prototype scene (not wired)
kind: feature
status: ready
chapter: ch10
parent: none
priority: low
size: S
model: sonnet
depends: [T-0711]
files: [src/game/minigames/redshift/RedshiftGame.ts, src/game/minigames/redshift/RedshiftGame.test.ts]
---
## Goal
A `MiniGameScene` that follows the pattern of `StarBarcodeGame`. The child drags or arrow-keys the galaxy cards into order. A wrong order calls `missed()`, and Skip appears after 2 misses. Copy is placeholder text in the scene file, marked "draft for owner".

It is NOT added to `minigameMap.ts`, `keys.ts` or the lazy scenes list. Wiring stays in T-0087, after the owner approves ch10.

Before building, read the Phaser 4 `scenes`, `input-keyboard-mouse-touch` and `text-and-bitmaptext` skills.
## Acceptance
- [ ] Tests fail first, then pass. They cover: keyboard reordering, `missed()` on a wrong order, `complete` on a right order, and no listeners or timers left after shutdown.
- [ ] Colour-blind check recorded. code-reviewer passes. `corepack pnpm gate` exits 0.
