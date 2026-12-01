---
id: T-0326
title: One resize path and one findUiRoot for the ui root
kind: cleanup
status: ready
chapter: none
size: S
model: sonnet
depends: [T-0243]
files: [src/game/ui/uiRoot.ts, src/game/ui/uiRoot.test.ts, src/game/ui/stageFrame.ts, src/game/ui/stageFrame.test.ts, src/game/shell.ts, src/game/shell.test.ts, src/game/scenes/TitleScene.ts, src/game/scenes/TitleScene.test.ts]
---

## Goal
Two cleanups found in review of T-0243.
1. `uiRootFor` and `createStageFrame` both register Phaser `resize` and `orientationchange` listeners (and window `resize`), so the layout runs twice per resize. Register once: either `uiRootFor` relies on the frame's listeners and only adds the CSS-variable refresh, or the frame exposes a hook.
2. `shell.ts` and `TitleScene.ts` each hold a copy of the "is this a real Phaser game" guard before calling `uiRootFor`. Replace both with one exported `findUiRoot(game)` in `uiRoot.ts` (returns the root element or undefined for partial fakes).

## Acceptance
- [ ] Test: one resize event runs the sync once; teardown removes every listener.
- [ ] shell.ts and TitleScene.ts import `findUiRoot`; no duplicated guard remains. Gate green.
