---
id: T-1788
title: Escape closes an open hint wherever focus is
kind: fix
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---
## Goal
From the review of T-1775. With the hint open, Shift+Tab can move focus back into the game. Escape then opens the pause menu and leaves the hint open.

- While the hint the child asked for is open, Escape closes it from anywhere in the game and returns focus to Hint. It must not also open the pause menu, which listens on `document` and skips events with `defaultPrevented`.
- With an open pause menu or settings dialog, Escape belongs to that dialog. The miss panel keeps its present behaviour.
- Remove any new listener on shutdown.

## Acceptance
- Fails first: Escape from a game button closes the hint and the event is default-prevented.
- With no hint open, Escape is left alone.
- After shutdown the listener is gone.
- Gate green, including build.
