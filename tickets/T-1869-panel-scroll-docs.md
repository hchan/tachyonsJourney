---
id: T-1869
title: Document the attempt panel's scrolling words and the newer Keep going behaviour
kind: docs
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1834, T-1865, T-1868, T-1841, T-1882]
files: [docs/KEYBOARD.md, docs/MINIGAMES.md, docs/ACCESSIBILITY.md]
---
## Goal
T-1834 split the attempt panel into a scrolling block of words above a row of buttons. When the
words do not fit, the block is a keyboard stop named "Hint and tip", or "Hint" when there is no tip (Shift+Tab from the buttons,
then the arrow keys, Page Up, Page Down, Home, End or Space). The row moves up when it would sit
under the Privacy link. `docs/KEYBOARD.md` and `docs/MINIGAMES.md` do not say any of this.

T-1865 changed "Keep going". `docs/KEYBOARD.md` ("After a win") still says focus does not move to it when a dialog closes. Now a win behind a dialog moves focus there once the last dialog closes, the 800 ms wait restarts at that moment, and a press is ignored while a dialog is open. The Keep going row in `docs/ACCESSIBILITY.md` leaves this out, and also that the fossil game's science fact is part of the button's description.

T-1868 (was T-1884): `docs/MINIGAMES.md` says each tug in `ch12.game` posts a line, "then the glide starts". The glide, and the first bead's line, now start 5 seconds (game time) after the second tug, so its line can be read. Steering works meanwhile. A skipped opening does not wait.

## Acceptance
- [ ] The `ch12.game` section of `docs/MINIGAMES.md` says this about the wait.
- [ ] `docs/KEYBOARD.md` and `docs/ACCESSIBILITY.md` describe Keep going as T-1865 built it.
- [ ] `docs/KEYBOARD.md` lists the stop and its keys under "After a miss".
- [ ] `docs/MINIGAMES.md` says where the panel's words and buttons sit.

## Notes / DO NOT
- Docs only. Check the names, keys and positions against `src/game/minigames/attemptPanel.ts` first.
