---
id: T-1869
title: Document the attempt panel's scrolling words and button row
kind: docs
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1834]
files: [docs/KEYBOARD.md, docs/MINIGAMES.md]
---
## Goal
T-1834 split the attempt panel into a scrolling block of words above a row of buttons. When the
words do not fit, the block is a keyboard stop named "Hint and tip", or "Hint" when there is no tip (Shift+Tab from the buttons,
then the arrow keys, Page Up, Page Down, Home, End or Space). The row moves up when it would sit
under the Privacy link. `docs/KEYBOARD.md` and `docs/MINIGAMES.md` do not say any of this.

## Acceptance
- [ ] `docs/KEYBOARD.md` lists the stop and its keys under "After a miss".
- [ ] `docs/MINIGAMES.md` says where the panel's words and buttons sit.

## Notes / DO NOT
- Docs only. Check the names, keys and positions against `src/game/minigames/attemptPanel.ts` first.
