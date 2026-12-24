---
id: T-1869
title: Bring the mini-game docs up to date with the panel, Keep going, Hint corner and held keys
kind: docs
status: ready
chapter: all
parent: none
priority: low
size: S
model: sonnet
depends: [T-1834, T-1865, T-1868, T-1841, T-1882]
files: [docs/KEYBOARD.md, docs/MINIGAMES.md, docs/ACCESSIBILITY.md, src/game/minigames/heldKey.contract.test.ts]
---
## Goal
T-1834 split the attempt panel into a scrolling block of words above a row of buttons. When the
words do not fit, the block is a keyboard stop named "Hint and tip", or "Hint" when there is no tip (Shift+Tab from the buttons,
then the arrow keys, Page Up, Page Down, Home, End or Space). The row moves up when it would sit
under the Privacy link. `docs/KEYBOARD.md` and `docs/MINIGAMES.md` do not say any of this.

T-1865 changed "Keep going". `docs/KEYBOARD.md` ("After a win") still says focus does not move to it when a dialog closes. Now a win behind a dialog moves focus there once the last dialog closes, the 800 ms wait restarts at that moment, and a press is ignored while a dialog is open. The Keep going row in `docs/ACCESSIBILITY.md` leaves this out, and also that the fossil game's science fact is part of the button's description.

T-1868 (was T-1884): `docs/MINIGAMES.md` says each tug in `ch12.game` posts a line, "then the glide starts". The glide, and the first bead's line, now start 5 seconds (game time) after the second tug, so its line can be read. Steering works meanwhile. A skipped opening does not wait.

T-1841 (was T-1887): "Hint" and "Keep going" sit in the top-left corner, level with Menu, in windows up to 1023px wide or up to 575px tall. The Hint bullet in `docs/MINIGAMES.md`, the Keep going row in `docs/ACCESSIBILITY.md` and the win paragraph in `docs/KEYBOARD.md` still say always top right. Say that holds in larger windows and link to `docs/UI-SCALE.md`.

T-1882 (was T-1890): every Ratio Mixer button cancels an auto-repeating Enter or Space, so a held key on a focused button acts once. The Ratio mixer row of `docs/KEYBOARD.md` and the `RatioMixerGame` `Enter` entry of `ALLOWED_HELD` in `heldKey.contract.test.ts` still say it keeps stepping. The M, N, E and R keys still step on every keydown: keep their entries.

## Acceptance
- [ ] No doc says the two buttons are at the top right without saying this holds only in larger windows.
- [ ] `docs/KEYBOARD.md` says Enter and Space on a focused mixer button act once per press, and the stale `Enter` entry is removed with `heldKey.contract.test.ts` green.
- [ ] Gate green.
- [ ] The `ch12.game` section of `docs/MINIGAMES.md` says this about the wait.
- [ ] `docs/KEYBOARD.md` and `docs/ACCESSIBILITY.md` describe Keep going as T-1865 built it.
- [ ] `docs/KEYBOARD.md` lists the stop and its keys under "After a miss".
- [ ] `docs/MINIGAMES.md` says where the panel's words and buttons sit.

## Notes / DO NOT
- Docs, plus the one allow-list entry. Check the names, keys and positions against `src/game/minigames/attemptPanel.ts` first.
