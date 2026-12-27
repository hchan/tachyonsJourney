---
id: T-1948
title: A pause pressed while a scene loads is kept
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/lazyScenes.ts, src/game/scenes/lazyScenes.test.ts, src/game/scenes/setpieces/TrailerScene.ts, src/game/scenes/setpieces/TrailerScene.test.ts]
---

## Goal

Found by reading the code, not reproduced in a browser: if the player pauses while a lazy scene's file is still loading, the pause is lost when the scene starts, and the trailer then takes the focus from the open pause menu. Remember the pause in `lazySceneRunner` and apply it after the delayed start; clear it on resume and stop. The trailer focuses Skip only when no other dialog is open.

## Acceptance

- [ ] Tests that fail without the change: pause before the load ends, pause then resume, pause then stop.
- [ ] Gate green.

## Notes / DO NOT

- DO NOT change any wording.
