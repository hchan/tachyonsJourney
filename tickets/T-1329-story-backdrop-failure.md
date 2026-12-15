---
id: T-1329
title: a failed story backdrop cannot block the story
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/StoryScene.ts, src/game/scenes/StoryScene.test.ts]
---
## Goal
StoryScene.create starts the backdrop with void this.mountBackdrop(...) and never catches. Test: with a rejecting mountStoryStage the lines still play, onDone fires once and there is no unhandled rejection. Edit StoryScene.ts (add a catch that draws the stars fallback) only if the test fails; if mountStoryStage already catches, this stays a guard test.
