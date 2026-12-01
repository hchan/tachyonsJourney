---
id: T-0275
title: BigBangScene.teardown throws on shutdown, the chapter 1 story never starts
kind: bug
status: in-progress
chapter: ch01
size: S
model: sonnet
depends: []
files: [src/game/scenes/setpieces/BigBangScene.ts, src/game/scenes/setpieces/BigBangScene.test.ts]
---

## Goal
Found by T-0246 (see docs/qa/gl-programs.md). In a `VITE_E2E=1` build in headless Chrome, New game -> Big Bang -> Skip (or the natural end) throws `TypeError: Cannot read properties of undefined (reading 'off')` in `BigBangScene.teardown`, raised from the scene's SHUTDOWN emit inside the camera `FADE_OUT_COMPLETE` -> `complete` -> Director `onDone` -> `stop` stack. Afterwards no scene is active and `ch01.wake` never shows. Suspect `this.cameras.main` (or `this.sound`) is already gone when `teardown` runs, because the cameras plugin shuts down first. Guard or reorder teardown, and reproduce in a unit test with a scene double whose `cameras.main` is undefined on shutdown. Confirm in a real browser that the story starts after Skip.

## Acceptance
- [ ] Test fails without the change.
- [ ] Skip and the natural end both reach the first story beat.
- [ ] Gate green.
