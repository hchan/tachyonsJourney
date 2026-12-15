---
id: T-1348
title: Title Continue with a real saved game and a throwing store
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: [T-1346]
files: [src/game/scenes/TitleScene.test.ts]
---
## Goal
Every createTitleController call in TitleScene.test.ts passes storage: undefined. Add two tests: a fake store holding progress shows Continue; a store whose getItem throws hides Continue and does not throw. First check TitleStory.restart.test.ts and tickets/done/T-1306-storage-read-notice.md; if already covered, report that and add nothing.
