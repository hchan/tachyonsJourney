---
id: T-1346
title: Title Settings saves once on release, not on every slider move
kind: bug
chapter: none
status: ready
priority: high
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---
## Goal
Planner found: TitleScene.ts ~627 onChange calls deps.director()?.updateSettings(patch) without the { persist: false } option the Settings panel sends during a drag (T-0324), and the TitleDirector.updateSettings type (~259) has no options argument. So the Title writes storage on every slider move. Widen the type and pass the options through, as shell.ts:140 does. Test first: a fake director gets { persist: false } during the drag and no options on release; it must fail before the fix.
