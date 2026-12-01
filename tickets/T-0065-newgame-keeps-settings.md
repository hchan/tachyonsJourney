---
id: T-0065
title: Director.newGame keeps the saved settings even before begin()
kind: code
status: draft
chapter: all
parent: T-0064
size: S
model: sonnet
depends: [T-0064]
files: [src/game/Director.ts, src/game/Director.test.ts]
---
## Goal
`Director.newGame()` builds the fresh save from `this.save.settings`, but `this.save` is only loaded in `begin()`. The Title's New game button calls `newGame()` on a Director that has not begun, so the player's saved settings (reduced motion, text size, difficulty) are replaced by defaults. Load the save (or at least its settings) from storage inside `newGame()` before resetting.

## Acceptance
- [ ] A test writes a save with non-default settings, calls `newGame()` on a fresh Director, and finds those settings kept.
- [ ] `corepack pnpm gate` passes.
