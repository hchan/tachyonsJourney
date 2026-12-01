---
id: T-0238
title: Render scale reaches paused scenes on resize
kind: bug
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0215]
files: [src/game/renderScale.ts, src/game/renderScale.test.ts]
---

## Goal
Review of b9fcec8: the game-level RESIZE handler uses game.scene.getScenes(true), which returns only RUNNING scenes. The Director pauses chapter scenes under the pause menu, so a resize or rotate while paused leaves that scene's camera at the old zoom after resume. Apply to paused/sleeping scenes too (getScenes(false) filtered by status > START), or reapply on Scenes.Events.RESUME and WAKE.

## Acceptance
- [ ] A test with a paused scene: resize, then resume, and the camera zoom matches the new k. Fails on today's code.
- [ ] Gate green.
