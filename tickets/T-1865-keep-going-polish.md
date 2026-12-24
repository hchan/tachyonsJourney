---
id: T-1865
title: Keep going rests behind a dialog, reads out the science fact and is easy to spot
kind: bug
status: ready
chapter: all
parent: none
priority: normal
size: M
model: sonnet
depends: [T-1846, T-1852, T-1857]
files: [src/game/minigames/MiniGameScene.ts, src/game/minigames/MiniGameScene.test.ts, src/game/minigames/keepGoing.contract.test.ts, src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---
## Goal
Small faults from the T-1846 reviews.
- Win, open Menu, then press "Keep going", which is still in view: the story moves on behind the open dialog. Ignore the press while a dialog is open (`otherModalOpen`).
- If the win happens while a dialog is open, focus never reaches "Keep going" after the dialog closes. Move it there then, and remove whatever listens for that on shutdown.
- In `ch08.fossils` the science fact shown on a win sits outside the live line, so a screen reader does not read it with the win. Include it in the button's description.
- The button is small and grey, much like Menu, though the game now waits for it. Give it a clear accent fill that also works in high contrast.

## Acceptance
- [ ] A test that fails first for each of the first three, including two scene restarts for the focus one.
- [ ] Text on the button has at least 4.5:1 contrast, and the focus ring still shows clearly against it. State the figures.
- [ ] Screenshots of a win in three games at 1280x720 and 1024x768, normal and largest text, normal and high contrast.
- [ ] Gate green.

## Notes / DO NOT
- DO NOT move the button (T-1841), change any wording, or add motion or flashing.
