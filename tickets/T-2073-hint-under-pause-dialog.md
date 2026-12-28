---
id: T-2073
title: The Hint button stays behind the Paused dialog and cannot be used there
kind: bug
status: draft
chapter: all
parent: none
priority: high
size: S
model: sonnet
depends: []
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts]
---
## Goal
In small windows the mini-game Hint button is painted over the Paused dialog and hides part of its text. Seen in headless Chrome at 480x270 and 640x360 with the largest text, in `ch01.game` and `ch11.game` loading behind the Menu: at 480x270 it covers the start of the "Paused" heading or of the mission line.

By reading, the cause is the Hint button's `z-index:20` in `MiniGameScene.mountHintButton`, above the dialog. "Keep going" uses the same value (not seen).

Also by reading: a click on Hint while the Menu is open runs `setHintAsked`, which moves the focus to the hint panel, out of the dialog. `PauseMenu` ignores Escape and Tab when the focus is outside it, so the keyboard is lost. Confirm it in a browser first.

## Acceptance
- [ ] With the Menu open, no mini-game button is painted over the dialog at 480x270 and 640x360 with the largest text, checked by screenshot.
- [ ] With any modal dialog open, Hint and Keep going cannot be pressed and the focus stays in the dialog.
- [ ] Tests that fail without the change.

## Notes / DO NOT
- Keep the Hint button usable over the game picture when no dialog is open.
