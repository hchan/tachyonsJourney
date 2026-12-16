---
id: T-1463
title: Title tests cover lazy-panel focus return, erase-Yes focus and first focus
kind: test
chapter: none
status: ready
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/TitleScene.test.ts]
---
## Goal
Three focus moves in TitleScene.ts have logic but no test. Tests only; do not edit the scene. Add a new `describe` block and keep the existing fakes; use `vi.spyOn(el, 'focus')` as the test near l.889 does.
1. A lazily loaded panel's `onClose` returns focus to the element that had it (TitleScene.ts ~l.429-433, 440-443). The test at TitleScene.test.ts ~l.1046 never calls `onClose`.
2. After Erase save then Yes, focus goes to New game (~l.641).
3. On open, focus starts on Continue, or New game when there is no save (~l.719).
Fails first: delete `refocus();` (~l.442), delete `dom.newButton.focus();` (~l.641), or change l.719 to `dom.newButton.focus()`; each passes today's tests.
