---
id: T-1640
title: Result and ending screens must not take focus from an open dialog
kind: bug
status: ready
chapter: none
parent: none
priority: normal
size: S
model: sonnet
depends: []
files: [src/game/scenes/ResultScene.ts, src/game/scenes/EndingScene.ts, src/game/scenes/ResultScene.test.ts, src/game/scenes/EndingScene.test.ts]
---
## Goal
ResultScene (about line 190) and EndingScene (about line 250) call focus() with no check for an open dialog. Same rule as T-1639: skip the focus when another dialog is open. Do not move the buttons.
First confirm the pause menu can really be open over these scenes. If it cannot, STOP and report; the ticket is then dropped.

## Acceptance
- Fails first: with a fake open dialog, the button focus is not called. Without one it still is. If a listed test file does not exist, STOP and report. Run code-reviewer. Gate green.
