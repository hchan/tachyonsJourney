---
id: T-0276
title: Director.startMiniGame(chapterId) public dev entry for the ?minigame jump
kind: task
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0088, T-0233]
files: [src/game/Director.ts, src/game/Director.test.ts]
---

## Goal
T-0234 cannot be built in src/main.ts alone: the Director has no public way to start one chapter's mini-game step (play() is private; replayChapter() starts at step 0 and only for finished chapters). Add a public `startMiniGame(chapterId): boolean` that finds the chapter's minigame step and calls play() with a done callback that exits to the Title (no save change, no progress). Then T-0234 calls it from main.ts under import.meta.env.DEV with parseMiniGameJump.

## Acceptance
- [ ] Unit test: startMiniGame('ch05-...') starts the mapped scene with DirectorMiniGameData; unknown id returns false.
- [ ] Does not write the save.
- [ ] Gate green.
