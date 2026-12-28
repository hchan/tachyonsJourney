---
id: T-2040
title: The held fossil hint keeps its place and stays reachable after a resize
kind: bug
status: ready
chapter: ch08
parent: T-1933
priority: low
size: S
model: sonnet
depends: [T-2039]
files: [src/game/minigames/fossils/FossilLayersGame.ts, src/game/minigames/fossils/FossilLayersGame.test.ts]
---

## Goal

Two small gaps from the review of T-2033, found by reading and not reproduced. Both concern very short windows, where the
hint takes the focus after a wrong stack (`holdHint()`).

- The hint's `focus` listener scrolls to its first line. Closing the Menu, or coming back to the browser tab, also focuses
  the hint again, so a player part way through loses their place.
- If the hint fitted when the stack was wrong and the window then shrinks or the text grows, the hint never becomes a Tab stop.

## Acceptance

- [ ] Reproduce each gap in headless Chrome first. If one does not happen, say so and leave that code alone.
- [ ] Closing the Menu leaves the hint scrolled where it was. Shift+Tab from the top layer still starts at the first line.
- [ ] After a wrong stack and then a smaller window, Shift+Tab reaches the hint. The resize itself does not move the focus.
- [ ] A test fails without each change.

## Notes / DO NOT

- Do not change the rules, the wording or the layout in normal windows.
