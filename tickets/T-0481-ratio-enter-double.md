---
id: T-0481
title: Ratio Mixer: Enter on a focused button must not also mix
kind: bug
status: ready
priority: high
chapter: ch09
parent: none
size: S
model: sonnet
depends: []
files: [src/game/minigames/ratio/RatioMixerGame.ts, src/game/minigames/ratio/RatioMixerGame.test.ts]
---
## Goal

`RatioMixerGame.ts:75` binds a window-level `keydown-ENTER` that runs `check()`. The scene also has DOM buttons (line 207). Pressing Enter on a focused pull or push button fires the browser's click (a change) and also `check()`, which can give a miss the child never asked for. The same bug was found in Star Barcode (T-0452). In the Enter handler, return early when the event target or `document.activeElement` is an `HTMLButtonElement`. After a Retry, put focus back on a game control.

## Acceptance

- [ ] Test: with a pull button focused, press Enter; assert there is no fail cue and the pull changed once.
- [ ] Tests fail first, then pass.
- [ ] `corepack pnpm gate` exits 0.
