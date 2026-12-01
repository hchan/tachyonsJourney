---
id: T-0065
title: New game after an ending must keep the saved settings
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
After an ending, a title tap calls `director.newGame()` before any save is loaded, so the saved settings (reduced motion, text size, mute) reset to defaults. Make `newGame()` carry the settings over.

## Acceptance
- [ ] A test: finish, set non-default settings, newGame, settings unchanged, progress reset.
- [ ] `corepack pnpm gate` passes.
