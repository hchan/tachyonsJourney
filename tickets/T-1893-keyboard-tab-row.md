---
id: T-1893
title: Say in KEYBOARD.md that the mini-game attempt panel does not trap Tab
kind: docs
status: draft
chapter: all
parent: none
priority: low
size: S
model: haiku
depends: [T-1869]
files: [docs/KEYBOARD.md]
---
## Goal
The "Everywhere" table in `docs/KEYBOARD.md` says Tab and Shift+Tab keep focus inside "every panel and dialog". The mini-game attempt panel (`src/game/minigames/attemptPanel.ts`) is a `role="group"`, not a dialog, and neither it nor `MiniGameScene.ts` handles Tab, so focus moves on past it. Narrow the two rows to the dialogs that do trap focus.

## Acceptance
- [ ] The two Tab rows no longer claim that the attempt panel keeps focus inside it.

## Notes / DO NOT
- Docs only. Check each panel's Tab handler before naming it.
